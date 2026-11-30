import threading
import time
from collections import defaultdict, deque
from typing import Deque, Dict, Tuple

from fastapi import FastAPI, Request
from fastapi.responses import JSONResponse
from starlette.middleware.base import BaseHTTPMiddleware

from app.core.logging_config import get_logger

logger = get_logger(__name__)

# Endpoint rate limits: (method, path) -> (max_requests, window_seconds)
RATE_LIMIT_RULES: Dict[Tuple[str, str], Tuple[int, int]] = {
    ("POST", "/api/ml/retrain"): (5, 60),
    ("POST", "/api/analyze"): (30, 60),
}

_REQUEST_LOG: Dict[Tuple[str, str], Deque[float]] = defaultdict(deque)
_LOCK = threading.Lock()


def reset_rate_limiter() -> None:
    """Clear in-memory sliding-window buckets (useful for test isolation)."""
    with _LOCK:
        _REQUEST_LOG.clear()


class RateLimitMiddleware(BaseHTTPMiddleware):
    """In-memory sliding-window rate limiter for compute-heavy endpoints."""

    async def dispatch(self, request: Request, call_next):
        rule = RATE_LIMIT_RULES.get((request.method.upper(), request.url.path))
        if rule is None:
            return await call_next(request)

        max_requests, window_sec = rule
        client_host = request.client.host if request.client else "unknown"
        bucket_key = (client_host, request.url.path)
        now = time.monotonic()

        with _LOCK:
            timestamps = _REQUEST_LOG[bucket_key]
            while timestamps and (now - timestamps[0]) > window_sec:
                timestamps.popleft()

            if len(timestamps) >= max_requests:
                retry_after = max(1, int(window_sec - (now - timestamps[0])))
                logger.warning(
                    "Rate limit exceeded for %s on %s (%d/%ds)",
                    client_host,
                    request.url.path,
                    max_requests,
                    window_sec,
                )
                return JSONResponse(
                    status_code=429,
                    content={
                        "status": "error",
                        "error_code": "RATE_LIMIT_EXCEEDED",
                        "message": "Too many requests. Please slow down and try again.",
                        "detail": "Rate limit exceeded for this endpoint.",
                        "retry_after": retry_after,
                    },
                    headers={"Retry-After": str(retry_after)},
                )

            timestamps.append(now)

        return await call_next(request)


def setup_rate_limiter(app: FastAPI) -> None:
    """Register in-memory rate limiting middleware on the FastAPI application."""
    app.add_middleware(RateLimitMiddleware)
