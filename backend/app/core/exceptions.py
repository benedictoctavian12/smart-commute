from typing import Any, Dict, Optional


class SmartCommuteException(Exception):
    """Base application exception carrying HTTP status and structured error code."""

    def __init__(
        self,
        message: str,
        status_code: int = 500,
        error_code: str = "INTERNAL_ERROR",
        details: Optional[Dict[str, Any]] = None,
    ) -> None:
        super().__init__(message)
        self.message = message
        self.status_code = status_code
        self.error_code = error_code
        self.details = details


class ExternalAPIError(SmartCommuteException):
    """Raised when an upstream external service (OSRM, BRouter, Open-Meteo) fails."""

    def __init__(
        self,
        message: str = "External upstream service request failed.",
        details: Optional[Dict[str, Any]] = None,
        status_code: int = 503,
    ) -> None:
        super().__init__(
            message=message,
            status_code=status_code,
            error_code="EXTERNAL_API_ERROR",
            details=details,
        )


class ModelNotReadyError(SmartCommuteException):
    """Raised when an ML artifact is missing or has not been loaded into memory."""

    def __init__(
        self,
        message: str = "Machine learning model is not ready.",
        details: Optional[Dict[str, Any]] = None,
    ) -> None:
        super().__init__(
            message=message,
            status_code=503,
            error_code="MODEL_NOT_READY",
            details=details,
        )


class RateLimitExceededError(SmartCommuteException):
    """Raised when a client exceeds allowed request quota for an endpoint."""

    def __init__(
        self,
        message: str = "Too many requests. Please try again later.",
        retry_after: int = 60,
        details: Optional[Dict[str, Any]] = None,
    ) -> None:
        self.retry_after = retry_after
        super().__init__(
            message=message,
            status_code=429,
            error_code="RATE_LIMIT_EXCEEDED",
            details=details,
        )
