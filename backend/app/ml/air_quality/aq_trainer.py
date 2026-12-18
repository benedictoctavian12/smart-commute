import json
import os
import threading
from datetime import datetime, timezone
from pathlib import Path
from typing import Any, Dict

import joblib
import numpy as np
import pandas as pd
from sklearn.ensemble import GradientBoostingRegressor
from sklearn.metrics import mean_absolute_error, mean_squared_error, r2_score
from sklearn.model_selection import train_test_split

from app.ml.air_quality.aq_fetcher import (
    AQ_DATASET_FILENAME,
    AQ_FEATURE_COLUMNS,
    AQ_LOCK,
    AQ_TARGET_COLUMN,
    ensure_aq_dataset,
)
from app.ml.air_quality.aq_store import get_aq_dataset_counts, refresh_aq_daily_data
from app.ml.storage import get_artifacts_dir, resolve_artifact_write_path, resolve_data_read_path

AQ_MODEL_FILENAME = "air_quality_model.joblib"
AQ_METADATA_FILENAME = "air_quality_metadata.json"
ARTIFACTS_DIR = get_artifacts_dir()
AQ_MODEL_PATH = ARTIFACTS_DIR / AQ_MODEL_FILENAME
AQ_METADATA_PATH = ARTIFACTS_DIR / AQ_METADATA_FILENAME
AQ_TRAINING_LOCK = threading.Lock()


def train_air_quality_model(refresh_data: bool = True) -> Dict[str, Any]:
    """
    Sync 5-corridor Jabodetabek AQ data, train GradientBoostingRegressor (80/20 split),
    and persist air_quality_model.joblib + evaluation metrics (R², MAE, RMSE).
    """
    with AQ_TRAINING_LOCK:
        if refresh_data:
            refresh_aq_daily_data(new_rows=96)
        else:
            ensure_aq_dataset(refresh=False)

        read_path = resolve_data_read_path(AQ_DATASET_FILENAME)
        with AQ_LOCK:
            df = pd.read_csv(read_path)

        X = df[AQ_FEATURE_COLUMNS].copy()
        y = df[AQ_TARGET_COLUMN].astype(float)
        X_train, X_test, y_train, y_test = train_test_split(
            X, y, test_size=0.20, random_state=42
        )

        model = GradientBoostingRegressor(
            n_estimators=140, learning_rate=0.08, max_depth=5,
            min_samples_split=4, min_samples_leaf=2, random_state=42,
        )
        model.fit(X_train, y_train)

        y_pred = model.predict(X_test)
        r2 = float(r2_score(y_test, y_pred))
        accuracy_pct = round(max(0.0, min(100.0, r2 * 100.0)), 2)
        mae = round(float(mean_absolute_error(y_test, y_pred)), 4)
        rmse = round(float(np.sqrt(mean_squared_error(y_test, y_pred))), 4)

        raw_imp = {col: round(float(imp), 4) for col, imp in zip(AQ_FEATURE_COLUMNS, model.feature_importances_)}
        feature_importances = dict(sorted(raw_imp.items(), key=lambda x: x[1], reverse=True))
        counts = get_aq_dataset_counts(df)

        metadata: Dict[str, Any] = {
            "status": "active",
            "model_key": "air_quality",
            "name": "Air Quality PM2.5 Regressor",
            "model_type": "Gradient Boosting Regressor",
            "algorithm": "GradientBoostingRegressor",
            "artifact": AQ_MODEL_FILENAME,
            "target": "pm2_5 (µg/m³)",
            "last_trained_at": datetime.now(timezone.utc).isoformat(),
            "total_records": int(counts["total_records"]),
            "recent_24h_records": int(counts["recent_24h_records"]),
            "recent_7d_records": int(counts["recent_7d_records"]),
            "train_samples": int(len(X_train)),
            "test_samples": int(len(X_test)),
            "r2_score": round(r2, 4),
            "accuracy_pct": accuracy_pct,
            "mae": mae,
            "rmse": rmse,
            "feature_importances": feature_importances,
        }

        model_path = resolve_artifact_write_path(AQ_MODEL_FILENAME, copy_if_missing=False)
        tmp_model = model_path.parent / f".{model_path.name}.tmp"
        joblib.dump(model, tmp_model, compress=3)
        os.replace(tmp_model, model_path)

        meta_path = resolve_artifact_write_path(AQ_METADATA_FILENAME, copy_if_missing=False)
        tmp_meta = meta_path.parent / f".{meta_path.name}.tmp"
        with open(tmp_meta, "w", encoding="utf-8") as f:
            json.dump(metadata, f, indent=2)
        os.replace(tmp_meta, meta_path)
        return metadata
