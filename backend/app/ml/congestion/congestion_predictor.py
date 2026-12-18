import json
import threading
from typing import Any, Dict, Optional

import joblib
import pandas as pd

from app.core.logging_config import get_logger
from app.ml.congestion.bpr_simulator import (
    FEATURE_COLUMNS, compute_realistic_congestion_multiplier, encode_route_type, is_rush_hour_flag,
)
from app.ml.congestion.congestion_trainer import (
    METADATA_FILENAME,
    MODEL_FILENAME,
    train_congestion_model,
)
from app.ml.congestion.dataset_store import get_dataset_counts
from app.ml.storage import resolve_artifact_read_path

logger = get_logger(__name__)

_MODEL_LOCK = threading.Lock()
_model: Any = None
_metadata: Optional[Dict[str, Any]] = None


def reload_congestion_model() -> Dict[str, Any]:
    """Load or reload trained congestion RandomForestRegressor from disk into memory."""
    global _model, _metadata
    with _MODEL_LOCK:
        model_path = resolve_artifact_read_path(MODEL_FILENAME)
        meta_path = resolve_artifact_read_path(METADATA_FILENAME)
        meta = train_congestion_model(refresh_weather=False) if (not model_path.exists() or not meta_path.exists()) else None
        if meta is not None:
            model_path = resolve_artifact_read_path(MODEL_FILENAME)
            meta_path = resolve_artifact_read_path(METADATA_FILENAME)
        _model = joblib.load(model_path)
        with open(meta_path, "r", encoding="utf-8") as f:
            _metadata = json.load(f)
        if meta is not None:
            _metadata = meta
        return dict(_metadata)


def initialize_congestion_model() -> Dict[str, Any]:
    """Ensure trained congestion model artifacts exist and load them into memory."""
    if _model is not None and _metadata is not None:
        return dict(_metadata)
    return reload_congestion_model()


def get_congestion_status() -> Dict[str, Any]:
    """Return congestion model evaluation metadata merged with live dataset counts."""
    meta = initialize_congestion_model()
    meta_path = resolve_artifact_read_path(METADATA_FILENAME)
    if meta_path.exists():
        try:
            with open(meta_path, "r", encoding="utf-8") as f:
                meta = json.load(f)
        except Exception:
            pass
    counts = get_dataset_counts()
    if counts["total_records"] > 0:
        meta.update(counts)
    meta["recent_24h_records"] = int(max(0, meta.get("recent_24h_records") or 0))
    meta["recent_7d_records"] = int(max(0, meta.get("recent_7d_records") or 0))
    return meta


def predict_congestion_multiplier(
    hour_of_day: int,
    day_of_week: int,
    distance_km: float,
    free_flow_duration_sec: float,
    route_type: Any = 0,
    temperature_c: float = 28.0,
    precipitation_mm: float = 0.0,
    wind_speed_kmh: float = 12.0,
    is_weekend: Optional[int] = None,
    is_rush_hour: Optional[int] = None,
) -> float:
    """Thread-safe congestion multiplier inference with deterministic BPR fallback."""
    hour, dow = int(max(0, min(23, hour_of_day))), int(max(0, min(6, day_of_week)))
    wknd = int(1 if dow >= 5 else 0) if is_weekend is None else int(bool(is_weekend))
    rush = is_rush_hour_flag(hour, wknd) if is_rush_hour is None else int(bool(is_rush_hour))
    rt = encode_route_type(route_type)
    dist, ff_sec = max(0.2, float(distance_km)), max(60.0, float(free_flow_duration_sec))
    temp, precip, wind = float(temperature_c), max(0.0, float(precipitation_mm)), max(0.0, float(wind_speed_kmh))

    try:
        initialize_congestion_model()
        with _MODEL_LOCK:
            model = _model
        if model is None:
            raise RuntimeError("Congestion model not loaded")
        features_df = pd.DataFrame([{
            "hour_of_day": hour, "day_of_week": dow, "is_weekend": wknd, "is_rush_hour": rush,
            "distance_km": dist, "free_flow_duration_sec": ff_sec, "route_type": rt,
            "temperature_c": temp, "precipitation_mm": precip, "wind_speed_kmh": wind,
        }], columns=FEATURE_COLUMNS)
        pred = float(model.predict(features_df)[0])
        return round(max(1.0, min(3.0, pred)), 4)
    except Exception as exc:
        logger.warning("Fallback BPR used: %s", exc)
        return compute_realistic_congestion_multiplier(hour, dow, wknd, rush, dist, ff_sec, rt, temp, precip, wind)
