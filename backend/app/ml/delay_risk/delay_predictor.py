import json
import threading
from typing import Any, Dict, Optional

import joblib
import pandas as pd

from app.core.logging_config import get_logger
from app.ml.congestion.bpr_simulator import encode_route_type
from app.ml.delay_risk.delay_dataset import (
    DELAY_DATASET_FILENAME, DELAY_FEATURE_COLUMNS, DELAY_LOCK, compute_latent_delay_prob, encode_driver_skill,
)
from app.ml.delay_risk.delay_trainer import (
    DELAY_METADATA_FILENAME, DELAY_MODEL_FILENAME, train_delay_model,
)
from app.ml.storage import resolve_artifact_read_path, resolve_data_read_path

logger = get_logger(__name__)

_DELAY_MODEL_LOCK = threading.Lock()
_delay_model: Any = None
_delay_metadata: Optional[Dict[str, Any]] = None


def reload_delay_model() -> Dict[str, Any]:
    """Load or reload trained RandomForestClassifier delay model into memory."""
    global _delay_model, _delay_metadata
    with _DELAY_MODEL_LOCK:
        model_path = resolve_artifact_read_path(DELAY_MODEL_FILENAME)
        meta_path = resolve_artifact_read_path(DELAY_METADATA_FILENAME)
        meta = train_delay_model(refresh_data=False) if (not model_path.exists() or not meta_path.exists()) else None
        if meta is not None:
            model_path = resolve_artifact_read_path(DELAY_MODEL_FILENAME)
            meta_path = resolve_artifact_read_path(DELAY_METADATA_FILENAME)
        _delay_model = joblib.load(model_path)
        with open(meta_path, "r", encoding="utf-8") as f:
            _delay_metadata = json.load(f)
        if meta is not None:
            _delay_metadata = meta
        return dict(_delay_metadata)


def initialize_delay_model() -> Dict[str, Any]:
    """Ensure trained delay risk classifier exists and is loaded into memory."""
    if _delay_model is not None and _delay_metadata is not None:
        return dict(_delay_metadata)
    return reload_delay_model()


def get_delay_status() -> Dict[str, Any]:
    """Return delay risk classifier evaluation metadata merged with live dataset count."""
    meta = initialize_delay_model()
    meta_path = resolve_artifact_read_path(DELAY_METADATA_FILENAME)
    if meta_path.exists():
        try:
            with open(meta_path, "r", encoding="utf-8") as f:
                meta = json.load(f)
        except Exception:
            pass
    dataset_path = resolve_data_read_path(DELAY_DATASET_FILENAME)
    if dataset_path.exists():
        try:
            with DELAY_LOCK:
                meta["total_records"] = int(len(pd.read_csv(dataset_path)))
        except Exception:
            pass
    meta["recent_24h_records"] = int(max(0, meta.get("recent_24h_records") or 0))
    meta["recent_7d_records"] = int(max(0, meta.get("recent_7d_records") or 0))
    return meta


def predict_delay_probability(
    buffer_minutes: float,
    distance_km: float,
    precipitation_mm: float,
    route_type: Any,
    congestion_multiplier: float,
    is_rush_hour: int = 0,
    driver_skill: Any = "normal",
    hmm_risk: Optional[float] = None,
) -> float:
    """Predict calibrated probability of arriving late using RandomForestClassifier.predict_proba."""
    buf, dist = float(buffer_minutes), max(0.2, float(distance_km))
    precip, rt = max(0.0, float(precipitation_mm)), encode_route_type(route_type)
    mult, rush = max(1.0, float(congestion_multiplier)), (1 if is_rush_hour else 0)
    skill_code = encode_driver_skill(driver_skill)

    try:
        initialize_delay_model()
        with _DELAY_MODEL_LOCK:
            model = _delay_model
        if model is None:
            raise RuntimeError("Delay classifier not loaded")
        features_df = pd.DataFrame([{
            "buffer_minutes": buf, "distance_km": dist, "precipitation_mm": precip,
            "route_type": rt, "congestion_multiplier": mult,
            "is_rush_hour": rush, "driver_skill_code": skill_code,
        }], columns=DELAY_FEATURE_COLUMNS)
        proba = float(model.predict_proba(features_df)[0][1])
    except Exception as exc:
        logger.warning("Fallback delay probability used: %s", exc)
        proba = compute_latent_delay_prob(buf, dist, precip, rt, mult, rush, skill_code)

    if hmm_risk is not None:
        proba = 0.82 * proba + 0.18 * float(hmm_risk)
    return round(float(max(0.03, min(0.99, proba))), 2)
