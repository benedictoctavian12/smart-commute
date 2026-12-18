import csv
from typing import Any, Dict, List, Optional

import numpy as np
import pandas as pd

from app.core.logging_config import get_logger
from app.ml.congestion.bpr_simulator import encode_route_type
from app.ml.congestion.dataset_store import ensure_dataset_ready
from app.ml.delay_risk.delay_dataset import (
    DELAY_DATASET_FILENAME, DELAY_FEATURE_COLUMNS, DELAY_LOCK,
    DELAY_TARGET_COLUMN, compute_latent_delay_prob, encode_driver_skill, ensure_delay_dataset,
)
from app.ml.storage import resolve_data_write_path

logger = get_logger(__name__)
MAX_DELAY_ROWS = 50000
DELAY_COLUMNS = [*DELAY_FEATURE_COLUMNS, DELAY_TARGET_COLUMN]


def sync_delay_from_traffic(new_rows: int = 96) -> pd.DataFrame:
    """
    Take latest rows from traffic_dataset.csv, generate time-buffer (delta t_buf)
    scenarios and binary is_late labels, and append to delay_dataset.csv.
    """
    delay_df = ensure_delay_dataset(refresh=False)
    traffic_df = ensure_dataset_ready()
    tail_traffic = traffic_df.tail(max(1, new_rows)).reset_index(drop=True)
    if len(tail_traffic) == 0:
        return delay_df

    rng = np.random.default_rng()
    generated: List[Dict[str, Any]] = []

    for i in range(new_rows):
        t_row = tail_traffic.iloc[i % len(tail_traffic)]
        dist = round(float(t_row.get("distance_km", 15.0)), 2)
        precip = round(float(t_row.get("precipitation_mm", 0.0)), 2)
        rt = encode_route_type(t_row.get("route_type", i % 4))
        mult = round(float(t_row.get("congestion_multiplier", 1.25)), 4)
        rush = int(t_row.get("is_rush_hour", 0))
        skill = int(rng.choice([0, 1, 2], p=[0.20, 0.55, 0.25]))
        buf = round(float(rng.uniform(-22.0, 38.0)), 2)

        prob = compute_latent_delay_prob(buf, dist, precip, rt, mult, rush, skill)
        noisy_p = float(np.clip(prob + float(rng.normal(0.0, 0.04)), 0.01, 0.99))
        is_late = 1 if noisy_p >= 0.50 else 0

        generated.append({
            "buffer_minutes": buf,
            "distance_km": dist,
            "precipitation_mm": precip,
            "route_type": rt,
            "congestion_multiplier": mult,
            "is_rush_hour": rush,
            "driver_skill_code": skill,
            DELAY_TARGET_COLUMN: is_late,
        })

    new_df = pd.DataFrame(generated, columns=DELAY_COLUMNS)
    updated_df = pd.concat([delay_df[DELAY_COLUMNS], new_df], ignore_index=True)
    if len(updated_df) > MAX_DELAY_ROWS:
        updated_df = updated_df.iloc[-MAX_DELAY_ROWS:].reset_index(drop=True)

    with DELAY_LOCK:
        write_path = resolve_data_write_path(DELAY_DATASET_FILENAME)
        updated_df.to_csv(write_path, index=False)
    return updated_df


def log_delay_observation(
    buffer_minutes: float,
    distance_km: float,
    precipitation_mm: float,
    route_type: Any,
    congestion_multiplier: float,
    is_rush_hour: int = 0,
    driver_skill: Any = "normal",
    p_late: Optional[float] = None,
) -> None:
    """Thread-safe append of a live route delay observation into delay_dataset.csv."""
    try:
        ensure_delay_dataset(refresh=False)
        buf = round(float(buffer_minutes), 2)
        dist = round(max(0.2, float(distance_km)), 2)
        precip = round(max(0.0, float(precipitation_mm)), 2)
        rt = encode_route_type(route_type)
        mult = round(max(1.0, float(congestion_multiplier)), 4)
        rush = 1 if is_rush_hour else 0
        skill = encode_driver_skill(driver_skill)
        prob = float(p_late) if p_late is not None else compute_latent_delay_prob(buf, dist, precip, rt, mult, rush, skill)
        row = {
            "buffer_minutes": buf, "distance_km": dist, "precipitation_mm": precip,
            "route_type": rt, "congestion_multiplier": mult, "is_rush_hour": rush,
            "driver_skill_code": skill, DELAY_TARGET_COLUMN: (1 if prob >= 0.50 else 0),
        }
        with DELAY_LOCK:
            write_path = resolve_data_write_path(DELAY_DATASET_FILENAME)
            exists = write_path.exists()
            with open(write_path, mode="a", newline="", encoding="utf-8") as f:
                writer = csv.DictWriter(f, fieldnames=DELAY_COLUMNS)
                if not exists:
                    writer.writeheader()
                writer.writerow(row)
    except Exception as exc:
        logger.warning("Failed logging delay observation: %s", exc)
