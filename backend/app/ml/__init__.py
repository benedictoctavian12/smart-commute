"""Machine Learning package for Smart Commute DSS."""

__all__ = [
    "FEATURE_COLUMNS",
    "TARGET_COLUMN",
    "encode_route_type",
    "ensure_dataset_ready",
    "log_route_observation",
    "refresh_daily_weather_data",
    "get_model_status",
    "initialize_ml_engine",
    "predict_congestion_multiplier",
    "reload_model",
    "train_and_evaluate_model",
]


def __getattr__(name: str):
    if name in {
        "FEATURE_COLUMNS",
        "TARGET_COLUMN",
        "encode_route_type",
        "ensure_dataset_ready",
        "log_route_observation",
        "refresh_daily_weather_data",
    }:
        from app.ml import data_pipeline

        return getattr(data_pipeline, name)
    if name in {
        "get_model_status",
        "initialize_ml_engine",
        "predict_congestion_multiplier",
        "reload_model",
    }:
        from app.ml import predictor

        return getattr(predictor, name)
    if name == "train_and_evaluate_model":
        from app.ml import train_model

        return getattr(train_model, name)
    raise AttributeError(f"module 'app.ml' has no attribute {name!r}")
