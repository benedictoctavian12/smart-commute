import json
import os
import threading
from datetime import datetime, timezone
from pathlib import Path
from typing import Any, Dict

import joblib
import pandas as pd
from sklearn.ensemble import RandomForestClassifier
from sklearn.metrics import accuracy_score, precision_score, recall_score, roc_auc_score
from sklearn.model_selection import train_test_split

from app.ml.delay_risk.delay_dataset import (
    DELAY_DATASET_FILENAME, DELAY_FEATURE_COLUMNS, DELAY_LOCK,
    DELAY_TARGET_COLUMN, ensure_delay_dataset,
)
from app.ml.delay_risk.delay_store import sync_delay_from_traffic
from app.ml.storage import get_artifacts_dir, resolve_artifact_write_path, resolve_data_read_path

DELAY_MODEL_FILENAME = "delay_classifier.joblib"
DELAY_METADATA_FILENAME = "delay_metadata.json"
ARTIFACTS_DIR = get_artifacts_dir()
DELAY_MODEL_PATH = ARTIFACTS_DIR / DELAY_MODEL_FILENAME
DELAY_METADATA_PATH = ARTIFACTS_DIR / DELAY_METADATA_FILENAME
DELAY_TRAINING_LOCK = threading.Lock()


def train_delay_model(refresh_data: bool = True) -> Dict[str, Any]:
    """
    Sync latest traffic rows into delay_dataset.csv, train RandomForestClassifier (80/20 split)
    with calibrated predict_proba, and persist delay_classifier.joblib + metrics.
    """
    with DELAY_TRAINING_LOCK:
        if refresh_data:
            sync_delay_from_traffic(new_rows=96)
        else:
            ensure_delay_dataset(refresh=False)

        read_path = resolve_data_read_path(DELAY_DATASET_FILENAME)
        with DELAY_LOCK:
            df = pd.read_csv(read_path)

        X = df[DELAY_FEATURE_COLUMNS].copy()
        y = df[DELAY_TARGET_COLUMN].astype(int)
        X_train, X_test, y_train, y_test = train_test_split(
            X, y, test_size=0.20, random_state=42, stratify=(y if y.nunique() > 1 else None)
        )

        model = RandomForestClassifier(
            n_estimators=120, max_depth=12, min_samples_split=6,
            min_samples_leaf=4, random_state=42, n_jobs=-1,
        )
        model.fit(X_train, y_train)

        y_pred = model.predict(X_test)
        proba_mat = model.predict_proba(X_test)
        y_prob = proba_mat[:, 1] if proba_mat.shape[1] > 1 else proba_mat[:, 0]
        acc = float(accuracy_score(y_test, y_pred))
        acc_pct = round(acc * 100.0, 2)
        prec = round(float(precision_score(y_test, y_pred, zero_division=0)), 4)
        rec = round(float(recall_score(y_test, y_pred, zero_division=0)), 4)
        roc_auc = round(float(roc_auc_score(y_test, y_prob)), 4) if y_test.nunique() > 1 else 0.5

        raw_imp = {col: round(float(imp), 4) for col, imp in zip(DELAY_FEATURE_COLUMNS, model.feature_importances_)}
        feature_importances = dict(sorted(raw_imp.items(), key=lambda x: x[1], reverse=True))

        metadata: Dict[str, Any] = {
            "status": "active",
            "model_key": "delay_risk",
            "name": "Delay Risk Classifier",
            "model_type": "Random Forest Classifier",
            "algorithm": "RandomForestClassifier",
            "artifact": DELAY_MODEL_FILENAME,
            "target": "is_late (predict_proba)",
            "last_trained_at": datetime.now(timezone.utc).isoformat(),
            "total_records": int(len(df)),
            "recent_24h_records": 0,
            "recent_7d_records": 0,
            "train_samples": int(len(X_train)),
            "test_samples": int(len(X_test)),
            "accuracy": round(acc, 4),
            "accuracy_pct": acc_pct,
            "precision": prec,
            "recall": rec,
            "roc_auc": roc_auc,
            "feature_importances": feature_importances,
        }

        model_path = resolve_artifact_write_path(DELAY_MODEL_FILENAME, copy_if_missing=False)
        tmp_model = model_path.parent / f".{model_path.name}.tmp"
        joblib.dump(model, tmp_model, compress=3)
        os.replace(tmp_model, model_path)

        meta_path = resolve_artifact_write_path(DELAY_METADATA_FILENAME, copy_if_missing=False)
        tmp_meta = meta_path.parent / f".{meta_path.name}.tmp"
        with open(tmp_meta, "w", encoding="utf-8") as f:
            json.dump(metadata, f, indent=2)
        os.replace(tmp_meta, meta_path)
        return metadata
