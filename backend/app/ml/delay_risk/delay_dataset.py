import math
import threading
from pathlib import Path
from typing import Any, Dict, List
import numpy as np
import pandas as pd

from app.ml.congestion.bpr_simulator import encode_route_type
from app.ml.storage import get_data_dir, resolve_data_read_path, resolve_data_write_path

DELAY_DATASET_FILENAME = "delay_dataset.csv"
DATA_DIR = get_data_dir()
DELAY_DATASET_PATH = DATA_DIR / DELAY_DATASET_FILENAME
DELAY_LOCK = threading.Lock()

DELAY_FEATURE_COLUMNS = [
    "buffer_minutes", "distance_km", "precipitation_mm", "route_type",
    "congestion_multiplier", "is_rush_hour", "driver_skill_code",
]
DELAY_TARGET_COLUMN = "is_late"


def encode_driver_skill(skill: Any) -> int:
    """Encode driver skill persona: 0=beginner, 1=normal, 2=pro."""
    if isinstance(skill, (int, np.integer)):
        return int(max(0, min(2, int(skill))))
    s = str(skill or "normal").strip().lower()
    return 2 if s == "pro" else (0 if s == "beginner" else 1)


def compute_latent_delay_prob(
    buffer_minutes: float, distance_km: float, precipitation_mm: float,
    route_type: Any, congestion_multiplier: float,
    is_rush_hour: int = 0, driver_skill_code: int = 1,
) -> float:
    """Compute realistic calibrated delay probability from buffer, route, weather, and congestion."""
    rt = encode_route_type(route_type)
    buf, dist = float(buffer_minutes), max(0.5, float(distance_km))
    precip, mult = max(0.0, float(precipitation_mm)), max(1.0, float(congestion_multiplier))
    rush, skill = (1 if is_rush_hour else 0), encode_driver_skill(driver_skill_code)

    mode_bias = {0: 0.35, 1: 0.45, 2: -0.15, 3: -0.85}.get(rt, 0.25)
    skill_shift = -0.45 if skill == 2 else (0.38 if skill == 0 else 0.0)
    rain_impact = 0.14 * precip if rt == 2 else (0.04 * precip if rt == 3 else 0.09 * precip)

    logit = -0.19 * buf + 1.85 * (mult - 1.0) + rain_impact + 0.025 * dist + (0.42 if rush else 0.0) + mode_bias + skill_shift - 0.35
    prob = 1.0 / (1.0 + math.exp(-max(-12.0, min(12.0, logit))))
    return round(float(max(0.02, min(0.99, prob))), 4)


def ensure_delay_dataset(refresh: bool = False, min_rows: int = 8000) -> pd.DataFrame:
    """Build or load binary classification dataset (is_late) for delay risk model."""
    read_path = resolve_data_read_path(DELAY_DATASET_FILENAME)
    if not refresh and read_path.exists():
        try:
            df = pd.read_csv(read_path)
            if len(df) >= 5000 and set(DELAY_FEATURE_COLUMNS + [DELAY_TARGET_COLUMN]).issubset(df.columns):
                return df
        except Exception:
            pass

    rng = np.random.default_rng(42)
    rows: List[Dict[str, Any]] = []
    for i in range(min_rows):
        rt = i % 4
        rush = 1 if rng.random() < 0.42 else 0
        skill = int(rng.choice([0, 1, 2], p=[0.20, 0.55, 0.25]))
        dist = round(float(rng.uniform(2.0, 42.0)), 2)
        precip = round(float(rng.choice([0.0, 0.0, 0.0, 1.2, 3.8, 7.5, 12.0]) * rng.uniform(0.8, 1.2)), 2)
        mult = round(float(np.clip(1.05 + (0.55 if rush else 0.15) + 0.05 * precip + rng.normal(0, 0.22), 1.0, 2.85)), 4)
        buf = round(float(rng.uniform(-22.0, 38.0)), 2)
        prob = compute_latent_delay_prob(buf, dist, precip, rt, mult, rush, skill)
        is_late = 1 if np.clip(prob + float(rng.normal(0.0, 0.045)), 0.01, 0.99) >= 0.50 else 0
        rows.append({
            "buffer_minutes": buf, "distance_km": dist, "precipitation_mm": precip,
            "route_type": rt, "congestion_multiplier": mult, "is_rush_hour": rush,
            "driver_skill_code": skill, DELAY_TARGET_COLUMN: is_late,
        })

    df = pd.DataFrame(rows)
    with DELAY_LOCK:
        write_path = resolve_data_write_path(DELAY_DATASET_FILENAME, copy_if_missing=False)
        df.to_csv(write_path, index=False)
    return df
