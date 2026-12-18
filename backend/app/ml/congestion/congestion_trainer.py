import json
import os
import threading
from datetime import datetime, timezone
from pathlib import Path
from typing import Any, Dict

import joblib
import numpy as np
from sklearn.ensemble import RandomForestRegressor
from sklearn.metrics import mean_absolute_error, mean_squared_error, r2_score
from sklearn.model_selection import train_test_split

from app.ml.congestion.bpr_simulator import FEATURE_COLUMNS, TARGET_COLUMN
from app.ml.congestion.dataset_store import (
    ensure_dataset_ready,
    get_dataset_counts,
    refresh_daily_weather_data,
)
from app.ml.storage import get_artifacts_dir, resolve_artifact_write_path

MODEL_FILENAME = "commute_model.joblib"
METADATA_FILENAME = "model_metadata.json"
ARTIFACTS_DIR = get_artifacts_dir()
MODEL_PATH = ARTIFACTS_DIR / MODEL_FILENAME
METADATA_PATH = ARTIFACTS_DIR / METADATA_FILENAME
TRAINING_LOCK = threading.Lock()


def train_congestion_model(refresh_weather: bool = False) -> Dict[str, Any]:
    """
    Train RandomForestRegressor (80/20 split) on 90-day traffic & weather features,
    persist commute_model.joblib and evaluation metadata.
    """
    with TRAINING_LOCK:
        df = refresh_daily_weather_data() if refresh_weather else ensure_dataset_ready()
        X = df[FEATURE_COLUMNS].copy()
        y = df[TARGET_COLUMN].astype(float)

        X_train, X_test, y_train, y_test = train_test_split(
            X, y, test_size=0.20, random_state=42
        )

        model = RandomForestRegressor(
            n_estimators=120,
            max_depth=14,
            min_samples_split=4,
            min_samples_leaf=2,
            random_state=42,
            n_jobs=-1,
        )
        model.fit(X_train, y_train)

        y_pred = model.predict(X_test)
        r2 = float(r2_score(y_test, y_pred))
        accuracy_pct = round(max(0.0, min(100.0, r2 * 100.0)), 2)
        mae = round(float(mean_absolute_error(y_test, y_pred)), 4)
        rmse = round(float(np.sqrt(mean_squared_error(y_test, y_pred))), 4)

        raw_imp = {
            col: round(float(imp), 4)
            for col, imp in zip(FEATURE_COLUMNS, model.feature_importances_)
        }
        feature_importances = dict(sorted(raw_imp.items(), key=lambda x: x[1], reverse=True))
        counts = get_dataset_counts(df)

        metadata: Dict[str, Any] = {
            "status": "active",
            "model_key": "congestion",
            "name": "Congestion RF Regressor",
            "model_type": "Random Forest Regressor",
            "algorithm": "RandomForestRegressor",
            "artifact": MODEL_FILENAME,
            "target": TARGET_COLUMN,
            "last_trained_at": datetime.now(timezone.utc).isoformat(),
            "total_records": counts["total_records"],
            "recent_24h_records": counts["recent_24h_records"],
            "recent_7d_records": counts["recent_7d_records"],
            "train_samples": int(len(X_train)),
            "test_samples": int(len(X_test)),
            "r2_score": round(r2, 4),
            "accuracy_pct": accuracy_pct,
            "accuracy_percentage": accuracy_pct,
            "mae": mae,
            "rmse": rmse,
            "feature_importances": feature_importances,
            "schedule_interval_hours": 24,
        }

        model_path = resolve_artifact_write_path(MODEL_FILENAME, copy_if_missing=False)
        tmp_model = model_path.parent / f".{model_path.name}.tmp"
        joblib.dump(model, tmp_model, compress=3)
        os.replace(tmp_model, model_path)

        metadata_path = resolve_artifact_write_path(METADATA_FILENAME, copy_if_missing=False)
        tmp_meta = metadata_path.parent / f".{metadata_path.name}.tmp"
        with open(tmp_meta, "w", encoding="utf-8") as f:
            json.dump(metadata, f, indent=2)
        os.replace(tmp_meta, metadata_path)
        return metadata


train_and_evaluate_model = train_congestion_model
