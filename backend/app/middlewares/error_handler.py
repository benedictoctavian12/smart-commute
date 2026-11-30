import httpx
from fastapi import FastAPI, Request
from fastapi.responses import JSONResponse

from app.core.exceptions import RateLimitExceededError, SmartCommuteException
from app.core.logging_config import get_logger

logger = get_logger(__name__)


async def smart_commute_exception_handler(request: Request, exc: SmartCommuteException) -> JSONResponse:
    """Handle domain-specific SmartCommuteException subclasses with structured JSON."""
    logger.warning(
        "Handled %s on %s %s: %s",
        exc.error_code,
        request.method,
        request.url.path,
        exc.message,
    )
    headers = {"Retry-After": str(exc.retry_after)} if isinstance(exc, RateLimitExceededError) else None
    return JSONResponse(
        status_code=exc.status_code,
        content={
            "status": "error",
            "error_code": exc.error_code,
            "message": exc.message,
            "detail": exc.message,
            "details": exc.details,
        },
        headers=headers,
    )


async def httpx_error_handler(request: Request, exc: httpx.HTTPError) -> JSONResponse:
    """Handle external upstream HTTP/timeout failures (OSRM, BRouter, Open-Meteo)."""
    logger.error("Upstream HTTP error on %s %s: %s", request.method, request.url.path, exc)
    return JSONResponse(
        status_code=503,
        content={
            "status": "error",
            "error_code": "EXTERNAL_API_ERROR",
            "message": "External service timeout or connection error.",
            "detail": str(exc),
        },
    )


async def unhandled_exception_handler(request: Request, exc: Exception) -> JSONResponse:
    """Catch-all handler returning structured JSON for unexpected server errors."""
    logger.exception("Unhandled error on %s %s: %s", request.method, request.url.path, exc)
    return JSONResponse(
        status_code=500,
        content={
            "status": "error",
            "error_code": "INTERNAL_SERVER_ERROR",
            "message": "An unexpected internal server error occurred.",
            "detail": str(exc),
        },
    )


def setup_error_handlers(app: FastAPI) -> None:
    """Register global exception handlers without overriding FastAPI 422/HTTPException."""
    app.add_exception_handler(SmartCommuteException, smart_commute_exception_handler)
    app.add_exception_handler(httpx.HTTPError, httpx_error_handler)
    app.add_exception_handler(Exception, unhandled_exception_handler)
