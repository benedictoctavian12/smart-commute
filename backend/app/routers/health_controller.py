import asyncio
import time
from datetime import datetime, timezone
from pathlib import Path
from typing import Dict

from fastapi import APIRouter

from app.ml.air_quality import aq_predictor
from app.ml.air_quality.aq_fetcher import AQ_DATASET_PATH
from app.ml.air_quality.aq_trainer import AQ_MODEL_PATH
from app.ml.congestion import congestion_predictor
from app.ml.congestion.congestion_trainer import MODEL_PATH
from app.ml.congestion.dataset_store import DATASET_PATH
from app.ml.delay_risk import delay_predictor
from app.ml.delay_risk.delay_dataset import DELAY_DATASET_PATH
from app.ml.delay_risk.delay_trainer import DELAY_MODEL_PATH
from app.ml.predictor import initialize_ml_engine
from app.schemas.health_schema import HealthCheckResponse

router = APIRouter(prefix="/api", tags=["Health Check"])
SERVER_START_TIME = time.time()


def _is_non_empty_file(path: Path) -> bool:
    return path.exists() and path.is_file() and path.stat().st_size > 0


def _inspect_system_health() -> HealthCheckResponse:
    if (
        congestion_predictor._model is None
        or aq_predictor._aq_model is None
        or delay_predictor._delay_model is None
    ):
        initialize_ml_engine()

    models_loaded: Dict[str, bool] = {
        "commute_model": congestion_predictor._model is not None and _is_non_empty_file(MODEL_PATH),
        "air_quality_model": aq_predictor._aq_model is not None and _is_non_empty_file(AQ_MODEL_PATH),
        "delay_classifier": delay_predictor._delay_model is not None and _is_non_empty_file(DELAY_MODEL_PATH),
    }
    datasets_available: Dict[str, bool] = {
        "traffic_dataset.csv": _is_non_empty_file(DATASET_PATH),
        "air_quality_dataset.csv": _is_non_empty_file(AQ_DATASET_PATH),
        "delay_dataset.csv": _is_non_empty_file(DELAY_DATASET_PATH),
    }

    all_models_ready = all(models_loaded.values())
    all_datasets_ready = all(datasets_available.values())
    status_label = "healthy" if (all_models_ready and all_datasets_ready) else "degraded"

    return HealthCheckResponse(
        status=status_label,
        service="Smart Commute DSS Core v2.0",
        version="2.0.0",
        uptime_seconds=round(max(0.0, time.time() - SERVER_START_TIME), 2),
        timestamp=datetime.now(timezone.utc).isoformat(),
        models_loaded=models_loaded,
        datasets_available=datasets_available,
        all_models_ready=all_models_ready,
        all_datasets_ready=all_datasets_ready,
    )


@router.get("/health", response_model=HealthCheckResponse)
async def health_check_api():
    """Inspect ML in-memory model status, CSV dataset availability, and server uptime."""
    return await asyncio.to_thread(_inspect_system_health)
