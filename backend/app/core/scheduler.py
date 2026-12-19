import asyncio
from contextlib import suppress
from typing import Any, Optional, Tuple

from app.core.logging_config import get_logger

try:
    from apscheduler.schedulers.asyncio import AsyncIOScheduler
except ImportError:
    AsyncIOScheduler = None

logger = get_logger(__name__)
RETRAIN_INTERVAL_SECONDS = 24 * 60 * 60


async def _run_scheduled_retrain() -> None:
    """Refresh daily telemetry and retrain ML models safely in a worker thread."""
    from app.ml.predictor import reload_model
    from app.ml.train_model import train_and_evaluate_model

    try:
        logger.info("Starting scheduled 24h ML model retraining.")
        await asyncio.to_thread(train_and_evaluate_model, True)
        await asyncio.to_thread(reload_model)
        logger.info("Scheduled ML model retraining completed successfully.")
    except Exception as exc:
        logger.error("Scheduled retraining failed: %s", exc)


async def _periodic_retrain_loop() -> None:
    """Fallback 24-hour background loop when APScheduler is unavailable."""
    while True:
        await asyncio.sleep(RETRAIN_INTERVAL_SECONDS)
        await _run_scheduled_retrain()


def start_retrain_scheduler() -> Tuple[Optional[Any], Optional[asyncio.Task]]:
    """Start APScheduler daily retrain job or fallback asyncio background task."""
    if AsyncIOScheduler is not None:
        scheduler = AsyncIOScheduler()
        scheduler.add_job(
            _run_scheduled_retrain,
            "interval",
            hours=24,
            id="daily_ml_retrain",
            replace_existing=True,
        )
        scheduler.start()
        logger.info("APScheduler started for daily ML retraining (24h interval).")
        return scheduler, None

    task = asyncio.create_task(_periodic_retrain_loop())
    logger.info("Fallback asyncio retrain loop started (24h interval).")
    return None, task


async def stop_retrain_scheduler(
    scheduler: Optional[Any],
    retrain_task: Optional[asyncio.Task],
) -> None:
    """Gracefully shut down APScheduler or cancel fallback asyncio task."""
    if scheduler is not None:
        scheduler.shutdown(wait=False)
        logger.info("APScheduler shut down.")
    if retrain_task is not None:
        retrain_task.cancel()
        with suppress(asyncio.CancelledError):
            await retrain_task
        logger.info("Fallback retrain loop cancelled.")
