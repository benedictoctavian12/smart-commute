from typing import Dict, Optional
from pydantic import BaseModel, ConfigDict, Field


class ModelEvaluationMetadata(BaseModel):
    """Explicit evaluation metrics, dataset size, and training timestamp for an ML model."""

    model_config = ConfigDict(extra="allow")

    status: str
    model_key: str
    name: str
    model_type: str
    algorithm: str
    artifact: str
    target: str
    last_trained_at: str
    trained_at: str
    total_records: int
    dataset_size: int
    recent_24h_records: Optional[int] = None
    recent_7d_records: Optional[int] = None
    train_samples: int
    test_samples: int
    r2_score: Optional[float] = None
    accuracy: Optional[float] = None
    accuracy_pct: float
    accuracy_percentage: Optional[float] = None
    mae: Optional[float] = None
    rmse: Optional[float] = None
    precision: Optional[float] = None
    recall: Optional[float] = None
    roc_auc: Optional[float] = None
    feature_importances: Dict[str, float] = Field(default_factory=dict)
    schedule_interval_hours: Optional[int] = None


class ModelsMapSchema(BaseModel):
    """Container holding evaluation metadata for all 3 hybrid AI models."""

    congestion: ModelEvaluationMetadata
    air_quality: ModelEvaluationMetadata
    delay_risk: ModelEvaluationMetadata


class MLStatusResponse(ModelEvaluationMetadata):
    """Response model for GET /api/ml/status."""

    pipeline_architecture: str
    active_models_count: int
    models: ModelsMapSchema
    congestion_model: ModelEvaluationMetadata
    air_quality_model: ModelEvaluationMetadata
    delay_risk_model: ModelEvaluationMetadata


class MLRetrainResponse(MLStatusResponse):
    """Response model for POST /api/ml/retrain."""
