import json
import os
from concurrent.futures import ThreadPoolExecutor
from typing import Any, Dict

from app.ml.air_quality.aq_trainer import (
    AQ_METADATA_PATH,
    AQ_MODEL_PATH,
    train_air_quality_model,
)
from app.ml.congestion.congestion_trainer import (
    ARTIFACTS_DIR,
    METADATA_PATH,
    MODEL_PATH,
    TRAINING_LOCK,
    train_congestion_model,
)
from app.ml.delay_risk.delay_trainer import (
    DELAY_METADATA_PATH,
    DELAY_MODEL_PATH,
    train_delay_model,
)


def compose_multi_model_metadata(
    congestion_meta: Dict[str, Any],
    aq_meta: Dict[str, Any],
    delay_meta: Dict[str, Any],
    persist: bool = False,
) -> Dict[str, Any]:
    """Combine evaluation metadata of all 3 hybrid AI models into a unified payload."""
    combined = dict(congestion_meta)
    combined["pipeline_architecture"] = "Multi-Model Hybrid AI Pipeline"
    combined["active_models_count"] = 3
    combined["models"] = {
        "congestion": congestion_meta,
        "air_quality": aq_meta,
        "delay_risk": delay_meta,
    }
    combined["congestion_model"] = congestion_meta
    combined["air_quality_model"] = aq_meta
    combined["delay_risk_model"] = delay_meta

    if persist:
        try:
            ARTIFACTS_DIR.mkdir(parents=True, exist_ok=True)
            tmp_meta = ARTIFACTS_DIR / f".{METADATA_PATH.name}.combined.tmp"
            with open(tmp_meta, "w", encoding="utf-8") as f:
                json.dump(combined, f, indent=2)
            os.replace(tmp_meta, METADATA_PATH)
        except Exception as exc:
            print(f"[TrainModel] Failed persisting combined metadata: {exc}")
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
    print(json.dumps(result, indent=2))
