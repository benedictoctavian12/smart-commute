from concurrent.futures import ThreadPoolExecutor
from typing import Any, Dict

from app.ml.air_quality.aq_predictor import (
    get_air_quality_status,
    initialize_air_quality_model,
    predict_ambient_pm25,
    reload_air_quality_model,
)
from app.ml.congestion.congestion_predictor import (
    get_congestion_status,
    initialize_congestion_model,
    predict_congestion_multiplier,
    reload_congestion_model,
)
from app.ml.delay_risk.delay_predictor import (
    get_delay_status,
    initialize_delay_model,
    predict_delay_probability,
    reload_delay_model,
)
from app.ml.train_model import compose_multi_model_metadata


def reload_model() -> Dict[str, Any]:
    """Reload all three trained ML models from disk into memory in parallel."""
    with ThreadPoolExecutor(max_workers=3) as executor:
        f_cong = executor.submit(reload_congestion_model)
        f_aq = executor.submit(reload_air_quality_model)
        f_delay = executor.submit(reload_delay_model)
        return compose_multi_model_metadata(f_cong.result(), f_aq.result(), f_delay.result())


def initialize_ml_engine() -> Dict[str, Any]:
    """Ensure all 3 model artifacts exist and are loaded into memory in parallel."""
    with ThreadPoolExecutor(max_workers=3) as executor:
        f_cong = executor.submit(initialize_congestion_model)
        f_aq = executor.submit(initialize_air_quality_model)
        f_delay = executor.submit(initialize_delay_model)
        return compose_multi_model_metadata(f_cong.result(), f_aq.result(), f_delay.result())


def get_model_status() -> Dict[str, Any]:
    """Return status and evaluation metrics for all 3 models in the Hybrid AI Pipeline."""
    with ThreadPoolExecutor(max_workers=3) as executor:
        f_cong = executor.submit(get_congestion_status)
        f_aq = executor.submit(get_air_quality_status)
        f_delay = executor.submit(get_delay_status)
        return compose_multi_model_metadata(f_cong.result(), f_aq.result(), f_delay.result())


__all__ = [
    "get_air_quality_status",
    "get_congestion_status",
    "get_delay_status",
    "get_model_status",
    "initialize_air_quality_model",
    "initialize_congestion_model",
    "initialize_delay_model",
    "initialize_ml_engine",
    "predict_ambient_pm25",
    "predict_congestion_multiplier",
    "predict_delay_probability",
    "reload_air_quality_model",
    "reload_congestion_model",
    "reload_delay_model",
    "reload_model",
]
