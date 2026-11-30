from typing import Dict
from pydantic import BaseModel


class ModelsHealthStatus(BaseModel):
    commute_model: bool
    air_quality_model: bool
    delay_classifier: bool


class DatasetsHealthStatus(BaseModel):
    traffic_dataset: bool
    air_quality_dataset: bool
    delay_dataset: bool


class HealthCheckResponse(BaseModel):
    status: str
    service: str
    version: str
    uptime_seconds: float
    timestamp: str
    models_loaded: Dict[str, bool]
    datasets_available: Dict[str, bool]
    all_models_ready: bool
    all_datasets_ready: bool
