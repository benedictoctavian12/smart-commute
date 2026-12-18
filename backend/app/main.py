import asyncio
import os
from contextlib import asynccontextmanager
from fastapi import FastAPI

from app.core.logging_config import get_logger, setup_logging
from app.core.scheduler import start_retrain_scheduler, stop_retrain_scheduler
from app.middlewares import (
    setup_cors,
    setup_error_handlers,
    setup_rate_limiter,
    setup_request_timing,
)
from app.ml.predictor import initialize_ml_engine
from app.routers import auth_controller, health_controller, ml_controller, route_controller

setup_logging()
logger = get_logger(__name__)


@asynccontextmanager
async def lifespan(app: FastAPI):
    logger.info("Initializing Smart Commute ML Engine on startup.")
    await asyncio.to_thread(initialize_ml_engine)
    scheduler, retrain_task = (None, None) if os.getenv("VERCEL") else start_retrain_scheduler()
    try:
        yield
    finally:
        await stop_retrain_scheduler(scheduler, retrain_task)


app = FastAPI(
    title="Smart Commute DSS API",
    description="Decision Support System API for Urban Mobility",
    version="2.0.0",
    docs_url="/api/docs",
    redoc_url="/api/redoc",
    openapi_url="/api/openapi.json",
    lifespan=lifespan,
)

# Middlewares & global exception handlers
setup_cors(app)
setup_request_timing(app)
setup_rate_limiter(app)
setup_error_handlers(app)

# Router Endpoints
app.include_router(route_controller.router)
app.include_router(auth_controller.router)
app.include_router(ml_controller.router)
app.include_router(health_controller.router)


@app.get("/")
def health_check():
    return {
        "status": "online",
        "engine": "Smart Commute DSS Core v2.0",
        "services": ["routing", "weather", "analytics", "auth", "ml", "health"],
    }
