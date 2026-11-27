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

from app.ml.data_pipeline import (
    FEATURE_COLUMNS,
    TARGET_COLUMN,
    ensure_dataset_ready,
    get_dataset_counts,
    refresh_daily_weather_data,
)

ARTIFACTS_DIR = Path(__file__).resolve().parent / "artifacts"
MODEL_PATH = ARTIFACTS_DIR / "commute_model.joblib"
METADATA_PATH = ARTIFACTS_DIR / "model_metadata.json"
TRAINING_LOCK = threading.Lock()


def train_and_evaluate_model(refresh_weather: bool = False) -> Dict[str, Any]:
    """
    Train RandomForestRegressor on universal traffic + Open-Meteo weather features,
    evaluate on 20% test split, and persist model artifact and evaluation metadata.
    Protected by TRAINING_LOCK to prevent concurrent write collisions.
    """
    with TRAINING_LOCK:
        ARTIFACTS_DIR.mkdir(parents=True, exist_ok=True)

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

        raw_importances = {
            col: round(float(imp), 4)
            for col, imp in zip(FEATURE_COLUMNS, model.feature_importances_)
        }
        feature_importances = dict(
            sorted(raw_importances.items(), key=lambda item: item[1], reverse=True)
        )

        counts = get_dataset_counts(df)
        metadata: Dict[str, Any] = {
            "status": "active",
            "model_type": "Random Forest Regressor",
            "algorithm": "RandomForestRegressor",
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

        tmp_model_path = ARTIFACTS_DIR / f".{MODEL_PATH.name}.tmp"
        joblib.dump(model, tmp_model_path, compress=3)
        os.replace(tmp_model_path, MODEL_PATH)

        tmp_meta_path = ARTIFACTS_DIR / f".{METADATA_PATH.name}.tmp"
        with open(tmp_meta_path, "w", encoding="utf-8") as f:
            json.dump(metadata, f, indent=2)
        os.replace(tmp_meta_path, METADATA_PATH)

        return metadata


if __name__ == "__main__":
    result = train_and_evaluate_model(refresh_weather=False)
    print(json.dumps(result, indent=2))
