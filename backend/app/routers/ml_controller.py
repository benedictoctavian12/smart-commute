import asyncio
from fastapi import APIRouter, HTTPException

from app.ml.air_quality.aq_trainer import train_air_quality_model
from app.ml.congestion.congestion_trainer import train_congestion_model
from app.ml.delay_risk.delay_trainer import train_delay_model
from app.ml.predictor import get_model_status, reload_model
from app.ml.train_model import compose_multi_model_metadata
from app.schemas.ml_schema import MLRetrainResponse, MLStatusResponse

router = APIRouter(prefix="/api/ml", tags=["Machine Learning Engine"])


@router.get("/status", response_model=MLStatusResponse)
async def ml_status():
    """Return status, evaluation metrics, and dataset statistics for all 3 hybrid AI models."""
    try:
        return await asyncio.to_thread(get_model_status)
    except Exception as exc:
        raise HTTPException(status_code=500, detail=str(exc))


@router.post("/retrain", response_model=MLRetrainResponse)
async def retrain_model():
    """Refresh datasets and retrain all 3 ML models (Congestion, Air Quality, Delay Risk) in parallel."""
    try:
        cong_meta, aq_meta, delay_meta = await asyncio.gather(
            asyncio.to_thread(train_congestion_model, True),
            asyncio.to_thread(train_air_quality_model, True),
            asyncio.to_thread(train_delay_model, True),
        )
        await asyncio.to_thread(compose_multi_model_metadata, cong_meta, aq_meta, delay_meta, True)
        return await asyncio.to_thread(reload_model)
    except Exception as exc:
        raise HTTPException(status_code=500, detail=str(exc))
