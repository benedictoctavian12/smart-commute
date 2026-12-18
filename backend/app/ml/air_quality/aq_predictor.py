import json
import math
import threading
from typing import Any, Dict, Optional

import joblib
import pandas as pd

from app.core.logging_config import get_logger
from app.ml.air_quality.aq_fetcher import AQ_FEATURE_COLUMNS
from app.ml.air_quality.aq_store import get_aq_dataset_counts
from app.ml.air_quality.aq_trainer import (
    AQ_METADATA_FILENAME,
    AQ_MODEL_FILENAME,
    train_air_quality_model,
)
from app.ml.congestion.bpr_simulator import is_rush_hour_flag
from app.ml.storage import resolve_artifact_read_path

logger = get_logger(__name__)

_AQ_MODEL_LOCK = threading.Lock()
_aq_model: Any = None
_aq_metadata: Optional[Dict[str, Any]] = None


def reload_air_quality_model() -> Dict[str, Any]:
    """Load or reload trained GradientBoostingRegressor air quality model into memory."""
    global _aq_model, _aq_metadata
    with _AQ_MODEL_LOCK:
        model_path = resolve_artifact_read_path(AQ_MODEL_FILENAME)
        meta_path = resolve_artifact_read_path(AQ_METADATA_FILENAME)
        meta = train_air_quality_model(refresh_data=False) if (not model_path.exists() or not meta_path.exists()) else None
        if meta is not None:
            model_path = resolve_artifact_read_path(AQ_MODEL_FILENAME)
            meta_path = resolve_artifact_read_path(AQ_METADATA_FILENAME)
        _aq_model = joblib.load(model_path)
        with open(meta_path, "r", encoding="utf-8") as f:
            _aq_metadata = json.load(f)
        if meta is not None:
            _aq_metadata = meta
        return dict(_aq_metadata)


def initialize_air_quality_model() -> Dict[str, Any]:
    """Ensure trained air quality model exists and is loaded into memory."""
    if _aq_model is not None and _aq_metadata is not None:
        return dict(_aq_metadata)
    return reload_air_quality_model()


def get_air_quality_status() -> Dict[str, Any]:
    """Return air quality model evaluation metadata merged with live CSV counts."""
    meta = initialize_air_quality_model()
    meta_path = resolve_artifact_read_path(AQ_METADATA_FILENAME)
    if meta_path.exists():
        try:
            with open(meta_path, "r", encoding="utf-8") as f:
                meta = json.load(f)
        except Exception:
            pass
    counts = get_aq_dataset_counts()
    if counts["total_records"] > 0:
        meta.update(counts)
    meta["recent_24h_records"] = int(max(0, meta.get("recent_24h_records") or 0))
    meta["recent_7d_records"] = int(max(0, meta.get("recent_7d_records") or 0))
    return meta


def predict_ambient_pm25(
    hour_of_day: int,
    is_weekend: int,
    congestion_multiplier: float,
    temperature_c: float = 28.0,
    precipitation_mm: float = 0.0,
    wind_speed_kmh: float = 12.0,
    is_rush_hour: Optional[int] = None,
    pm10: Optional[float] = None,
    carbon_monoxide: Optional[float] = None,
    nitrogen_dioxide: Optional[float] = None,
) -> float:
    """Predict ambient PM2.5 (µg/m³) using trained GradientBoostingRegressor."""
    hour, wknd = int(max(0, min(23, hour_of_day))), int(bool(is_weekend))
    rush = is_rush_hour_flag(hour, wknd) if is_rush_hour is None else int(bool(is_rush_hour))
    mult, temp = max(1.0, float(congestion_multiplier)), float(temperature_c)
    precip, wind = max(0.0, float(precipitation_mm)), max(0.0, float(wind_speed_kmh))
    diurnal = 6.0 * math.sin((hour - 5) * math.pi / 12.0)

    est_pm10 = float(pm10) if pm10 is not None else max(14.0, 38.0 + 36.0 * (mult - 1.0) + (11.0 if rush else 0.0) - 2.2 * precip - 0.65 * wind + diurnal)
    est_co = float(carbon_monoxide) if carbon_monoxide is not None else max(180.0, 340.0 + 430.0 * (mult - 1.0) + (95.0 if rush else 0.0) - 10.0 * wind)
    est_no2 = float(nitrogen_dioxide) if nitrogen_dioxide is not None else max(8.0, 18.0 + 28.0 * (mult - 1.0) + (7.5 if rush else 0.0) - 0.45 * wind)

    try:
        initialize_air_quality_model()
        with _AQ_MODEL_LOCK:
            model = _aq_model
        if model is None:
            raise RuntimeError("AQ model not loaded")
        features_df = pd.DataFrame([{
            "hour_of_day": hour, "is_weekend": wknd, "is_rush_hour": rush,
            "temperature_c": temp, "precipitation_mm": precip, "wind_speed_kmh": wind,
            "congestion_multiplier": mult, "pm10": est_pm10,
            "carbon_monoxide": est_co, "nitrogen_dioxide": est_no2,
        }], columns=AQ_FEATURE_COLUMNS)
        return round(max(8.0, min(200.0, float(model.predict(features_df)[0]))), 1)
    except Exception as exc:
        logger.warning("Fallback PM2.5 used: %s", exc)
        fallback = 0.62 * est_pm10 + 0.015 * est_co + 0.22 * est_no2 + 8.5 * (mult - 1.0) - 1.15 * precip
        return round(max(10.0, min(180.0, fallback)), 1)
