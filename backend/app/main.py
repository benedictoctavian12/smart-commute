import asyncio
from contextlib import asynccontextmanager, suppress
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.ml.predictor import initialize_ml_engine, reload_model
from app.ml.train_model import train_and_evaluate_model
from app.routers import auth_controller, ml_controller, route_controller

try:
    from apscheduler.schedulers.asyncio import AsyncIOScheduler
except ImportError:
    AsyncIOScheduler = None

RETRAIN_INTERVAL_SECONDS = 24 * 60 * 60


async def _run_scheduled_retrain() -> None:
    """Refresh daily weather telemetry and retrain the ML model safely in a worker thread."""
    try:
        await asyncio.to_thread(train_and_evaluate_model, True)
        await asyncio.to_thread(reload_model)
    except Exception as exc:
        print(f"[ML Scheduler] Scheduled retraining failed: {exc}")


async def _periodic_retrain_loop() -> None:
    """Fallback 24-hour background retraining loop when APScheduler is unavailable."""
    while True:
        await asyncio.sleep(RETRAIN_INTERVAL_SECONDS)
        await _run_scheduled_retrain()


@asynccontextmanager
async def lifespan(app: FastAPI):
    # Initialize/load model once on startup (trains automatically only if artifacts are missing)
    await asyncio.to_thread(initialize_ml_engine)

    scheduler = None
    retrain_task = None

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
    else:
        retrain_task = asyncio.create_task(_periodic_retrain_loop())

    try:
        yield
    finally:
        if scheduler is not None:
            scheduler.shutdown(wait=False)
        if retrain_task is not None:
            retrain_task.cancel()
            with suppress(asyncio.CancelledError):
                await retrain_task


app = FastAPI(
    title="Smart Commute DSS API",
    description="Decision Support System API for Urban Mobility",
    version="2.0.0",
    lifespan=lifespan,
)

# Konfigurasi CORS
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Router Endpoints
app.include_router(route_controller.router)
app.include_router(auth_controller.router)
app.include_router(ml_controller.router)


@app.get("/")
def health_check():
    return {
        "status": "online",
        "engine": "Smart Commute DSS Core v2.0",
        "services": ["routing", "weather", "analytics", "auth", "ml"],
    }
