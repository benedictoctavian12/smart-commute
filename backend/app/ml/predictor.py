import json
import threading
from typing import Any, Dict, Optional

import joblib
import pandas as pd

from app.ml.data_pipeline import (
    FEATURE_COLUMNS,
    compute_realistic_congestion_multiplier,
    encode_route_type,
    get_dataset_counts,
    is_rush_hour_flag,
)
from app.ml.train_model import METADATA_PATH, MODEL_PATH, train_and_evaluate_model

_MODEL_LOCK = threading.Lock()
_model: Any = None
_metadata: Optional[Dict[str, Any]] = None


def reload_model() -> Dict[str, Any]:
    """Load or reload trained model and metadata from disk into memory."""
    global _model, _metadata
    with _MODEL_LOCK:
        if not MODEL_PATH.exists() or not METADATA_PATH.exists():
            meta = train_and_evaluate_model(refresh_weather=False)
        else:
            meta = None

        _model = joblib.load(MODEL_PATH)
        with open(METADATA_PATH, "r", encoding="utf-8") as f:
            _metadata = json.load(f)

        if meta is not None:
            _metadata = meta
        return dict(_metadata)


def initialize_ml_engine() -> Dict[str, Any]:
    """Ensure trained model artifacts exist and load them into memory."""
    global _model, _metadata
    if _model is not None and _metadata is not None:
        return dict(_metadata)
    return reload_model()


def get_model_status() -> Dict[str, Any]:
    """Return current ML evaluation metadata merged with live dataset counts."""
    meta = initialize_ml_engine()
    if METADATA_PATH.exists():
        try:
            with open(METADATA_PATH, "r", encoding="utf-8") as f:
                meta = json.load(f)
        except Exception:
            pass

    counts = get_dataset_counts()
    if counts["total_records"] > 0:
        meta["total_records"] = counts["total_records"]
        meta["recent_24h_records"] = counts["recent_24h_records"]
        meta["recent_7d_records"] = counts["recent_7d_records"]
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
    """
    Predict congestion multiplier using the in-memory RandomForestRegressor model,
    with deterministic physical fallback if inference ever fails.
    """
    hour = int(max(0, min(23, hour_of_day)))
    dow = int(max(0, min(6, day_of_week)))
    weekend_flag = int(1 if dow >= 5 else 0) if is_weekend is None else int(bool(is_weekend))
    rush_flag = is_rush_hour_flag(hour, weekend_flag) if is_rush_hour is None else int(bool(is_rush_hour))
    rt = encode_route_type(route_type)
    dist = max(0.2, float(distance_km))
    ff_sec = max(60.0, float(free_flow_duration_sec))
    temp = float(temperature_c)
    precip = max(0.0, float(precipitation_mm))
    wind = max(0.0, float(wind_speed_kmh))

    try:
        initialize_ml_engine()
        with _MODEL_LOCK:
            model = _model

        if model is None:
            raise RuntimeError("ML model is not loaded")

        features_df = pd.DataFrame(
            [
                {
                    "hour_of_day": hour,
                    "day_of_week": dow,
                    "is_weekend": weekend_flag,
                    "is_rush_hour": rush_flag,
                    "distance_km": dist,
                    "free_flow_duration_sec": ff_sec,
                    "route_type": rt,
                    "temperature_c": temp,
                    "precipitation_mm": precip,
                    "wind_speed_kmh": wind,
                }
            ],
            columns=FEATURE_COLUMNS,
        )
        pred = float(model.predict(features_df)[0])
        return round(max(1.0, min(3.0, pred)), 4)
    except Exception as exc:
        print(f"[ML Predictor] Fallback prediction used due to: {exc}")
        return compute_realistic_congestion_multiplier(
            hour_of_day=hour,
            day_of_week=dow,
            is_weekend=weekend_flag,
            is_rush_hour=rush_flag,
            distance_km=dist,
            free_flow_duration_sec=ff_sec,
            route_type=rt,
            temperature_c=temp,
            precipitation_mm=precip,
            wind_speed_kmh=wind,
        )
