import json
import os
from concurrent.futures import ThreadPoolExecutor
from typing import Any, Dict

from app.core.logging_config import get_logger
from app.ml.air_quality.aq_trainer import AQ_METADATA_PATH, AQ_MODEL_PATH, train_air_quality_model
from app.ml.congestion.congestion_trainer import (
    ARTIFACTS_DIR, METADATA_FILENAME, METADATA_PATH, MODEL_PATH, TRAINING_LOCK, train_congestion_model,
)
from app.ml.delay_risk.delay_trainer import DELAY_METADATA_PATH, DELAY_MODEL_PATH, train_delay_model
from app.ml.storage import resolve_artifact_write_path

logger = get_logger(__name__)


def _enrich_meta(meta: Dict[str, Any]) -> Dict[str, Any]:
    enriched = dict(meta)
    enriched["dataset_size"] = int(enriched.get("total_records", enriched.get("dataset_size", 0)) or 0)
    enriched["total_records"] = int(enriched.get("total_records", enriched["dataset_size"]) or 0)
    enriched["recent_24h_records"] = int(max(0, enriched.get("recent_24h_records") or 0))
    enriched["recent_7d_records"] = int(max(0, enriched.get("recent_7d_records") or 0))
    enriched["trained_at"] = str(enriched.get("last_trained_at", enriched.get("trained_at", "")))
    return enriched


def compose_multi_model_metadata(
    congestion_meta: Dict[str, Any],
    aq_meta: Dict[str, Any],
    delay_meta: Dict[str, Any],
    persist: bool = False,
) -> Dict[str, Any]:
    """Combine evaluation metadata of all 3 hybrid AI models into a unified payload."""
    cong_e, aq_e, delay_e = _enrich_meta(congestion_meta), _enrich_meta(aq_meta), _enrich_meta(delay_meta)
    combined = dict(cong_e)
    combined["pipeline_architecture"] = "Multi-Model Hybrid AI Pipeline"
    combined["active_models_count"] = 3
    combined["models"] = {"congestion": cong_e, "air_quality": aq_e, "delay_risk": delay_e}
    combined["congestion_model"] = cong_e
    combined["air_quality_model"] = aq_e
    combined["delay_risk_model"] = delay_e

    if persist:
        try:
            meta_path = resolve_artifact_write_path(METADATA_FILENAME, copy_if_missing=False)
            tmp_meta = meta_path.parent / f".{meta_path.name}.combined.tmp"
            with open(tmp_meta, "w", encoding="utf-8") as f:
                json.dump(combined, f, indent=2)
            os.replace(tmp_meta, meta_path)
        except Exception as exc:
            logger.warning("Failed persisting combined metadata: %s", exc)
    return combined


def train_all_models(refresh_weather: bool = False) -> Dict[str, Any]:
    """Train all 3 ML models (Congestion RF, Air Quality GBR, Delay Risk RFC) in parallel."""
    with ThreadPoolExecutor(max_workers=3) as executor:
        f_cong = executor.submit(train_congestion_model, refresh_weather)
        f_aq = executor.submit(train_air_quality_model, refresh_weather)
        f_delay = executor.submit(train_delay_model, refresh_weather)
        cong_meta = f_cong.result()
        aq_meta = f_aq.result()
        delay_meta = f_delay.result()
    return compose_multi_model_metadata(cong_meta, aq_meta, delay_meta, persist=True)


def train_and_evaluate_model(refresh_weather: bool = False) -> Dict[str, Any]:
    """Backward-compatible entry point that trains and evaluates all 3 hybrid ML models."""
    return train_all_models(refresh_weather=refresh_weather)


if __name__ == "__main__":
    result = train_all_models(refresh_weather=False)
    logger.info("Training completed:\n%s", json.dumps(result, indent=2))
