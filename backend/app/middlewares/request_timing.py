import time
from fastapi import FastAPI, Request
from starlette.middleware.base import BaseHTTPMiddleware

from app.core.logging_config import get_logger

access_logger = get_logger("app.access")


class RequestTimingMiddleware(BaseHTTPMiddleware):
    """Measure HTTP request latency, attach X-Process-Time header, and log access."""

    async def dispatch(self, request: Request, call_next):
        start_time = time.perf_counter()
        response = await call_next(request)
        elapsed_ms = (time.perf_counter() - start_time) * 1000.0
        response.headers["X-Process-Time"] = f"{elapsed_ms:.2f}ms"
        access_logger.info(
            "%s %s -> %d (%.2fms)",
            request.method,
            request.url.path,
            response.status_code,
            elapsed_ms,
        )
        return response


def setup_request_timing(app: FastAPI) -> None:
    """Register request timing & access logging middleware on the FastAPI app."""
    app.add_middleware(RequestTimingMiddleware)
