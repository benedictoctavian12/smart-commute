import asyncio
from fastapi import APIRouter, HTTPException

from app.ml.predictor import get_model_status, reload_model
from app.ml.train_model import train_and_evaluate_model

router = APIRouter(prefix="/api/ml", tags=["Machine Learning Engine"])


@router.get("/status")
async def ml_status():
    """Return current Random Forest model status, evaluation metrics, and dataset statistics."""
    try:
        return await asyncio.to_thread(get_model_status)
    except Exception as exc:
        raise HTTPException(status_code=500, detail=str(exc))


@router.post("/retrain")
async def retrain_model():
    """Refresh 24h weather & telemetry dataset, retrain Random Forest model, and reload into memory."""
    try:
        await asyncio.to_thread(train_and_evaluate_model, True)
        metadata = await asyncio.to_thread(reload_model)
        return metadata
    except Exception as exc:
        raise HTTPException(status_code=500, detail=str(exc))
