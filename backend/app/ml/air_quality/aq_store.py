import csv
import math
from concurrent.futures import ThreadPoolExecutor
from datetime import datetime, timedelta, timezone
from typing import Any, Dict, List, Optional

import numpy as np
import pandas as pd

from app.core.logging_config import get_logger
from app.ml.air_quality.aq_fetcher import (
    AQ_COLUMNS, AQ_DATASET_FILENAME, AQ_LOCK, AQ_TARGET_COLUMN,
    JABODETABEK_CORRIDORS, build_aq_row, ensure_aq_dataset, fetch_open_meteo_air_quality,
)
from app.ml.congestion.bpr_simulator import is_rush_hour_flag
from app.ml.congestion.weather_fetcher import fetch_open_meteo_historical_weather
from app.ml.storage import resolve_data_read_path, resolve_data_write_path

logger = get_logger(__name__)
MAX_AQ_ROWS = 50000


def get_aq_dataset_counts(df: Optional[pd.DataFrame] = None) -> Dict[str, int]:
    """Compute total, last-24h, and last-7d record counts from air_quality_dataset.csv."""
    try:
        read_path = resolve_data_read_path(AQ_DATASET_FILENAME)
        if df is None and read_path.exists():
            with AQ_LOCK:
                df = pd.read_csv(read_path)
        if df is None or len(df) == 0 or "timestamp" not in df.columns:
            return {
                "total_records": 0 if df is None else int(len(df)),
                "recent_24h_records": 0,
                "recent_7d_records": 0,
            }
        ts = pd.to_datetime(df["timestamp"], utc=True, errors="coerce")
        now = pd.Timestamp.now(tz="UTC")
        return {
            "total_records": int(len(df)),
            "recent_24h_records": int(max(0, (ts >= (now - pd.Timedelta(hours=24))).sum())),
            "recent_7d_records": int(max(0, (ts >= (now - pd.Timedelta(days=7))).sum())),
        }
    except Exception:
        return {"total_records": 0, "recent_24h_records": 0, "recent_7d_records": 0}


def _fetch_corridor_bundle(corridor: tuple) -> tuple:
    _, lat, lng = corridor
    w_rows = fetch_open_meteo_historical_weather(lat=lat, lng=lng, past_days=2)
    aq_map = fetch_open_meteo_air_quality(lat=lat, lng=lng, past_days=2)
    return (w_rows[-24:] if len(w_rows) >= 24 else w_rows), aq_map


def refresh_aq_daily_data(new_rows: int = 96) -> pd.DataFrame:
    """
    Pull recent Open-Meteo weather & AQ across 5 Jabodetabek corridors
    (Jakarta Pusat, Selatan, Barat, Timur, Utara) and rolling-append 96 rows.
    """
    df = ensure_aq_dataset(refresh=False)
    with ThreadPoolExecutor(max_workers=5) as ex:
        bundles = list(ex.map(_fetch_corridor_bundle, JABODETABEK_CORRIDORS))

    rng, now = np.random.default_rng(), datetime.now(timezone.utc)
    valid_bundles = [(w_tail, aq_map) for w_tail, aq_map in bundles if w_tail]
    if not valid_bundles:
        return df
    rows: List[Dict[str, Any]] = []
    for i in range(new_rows):
        w_tail, aq_map = valid_bundles[i % len(valid_bundles)]
        w_idx = i % len(w_tail)
        ts_str = (now - timedelta(minutes=int((new_rows - i) * 15))).isoformat()
        rows.append(build_aq_row(w_tail[w_idx], aq_map.get(w_idx), rng, i, ts_override=ts_str))

    new_df = pd.DataFrame(rows, columns=AQ_COLUMNS)
    updated = pd.concat([df[AQ_COLUMNS], new_df], ignore_index=True)
    if len(updated) > MAX_AQ_ROWS:
        updated = updated.iloc[-MAX_AQ_ROWS:].reset_index(drop=True)

    with AQ_LOCK:
        write_path = resolve_data_write_path(AQ_DATASET_FILENAME)
        updated.to_csv(write_path, index=False)
    return updated


def log_aq_observation(
    hour_of_day: int,
    is_weekend: int,
    temperature_c: float,
    precipitation_mm: float,
    wind_speed_kmh: float,
    congestion_multiplier: float,
    predicted_pm25: float,
    is_rush_hour: Optional[int] = None,
) -> None:
    """Thread-safe append of a live route air quality observation into air_quality_dataset.csv."""
    try:
        ensure_aq_dataset(refresh=False)
        hour = int(max(0, min(23, hour_of_day)))
        wknd = int(bool(is_weekend))
        rush = is_rush_hour_flag(hour, wknd) if is_rush_hour is None else int(bool(is_rush_hour))
        mult = round(max(1.0, float(congestion_multiplier)), 4)
        temp = round(float(temperature_c), 1)
        precip = round(max(0.0, float(precipitation_mm)), 2)
        wind = round(max(0.0, float(wind_speed_kmh)), 1)
        diurnal = 6.0 * math.sin((hour - 5) * math.pi / 12.0)

        row = {
            "timestamp": datetime.now(timezone.utc).isoformat(),
            "hour_of_day": hour,
            "is_weekend": wknd,
            "is_rush_hour": rush,
            "temperature_c": temp,
            "precipitation_mm": precip,
            "wind_speed_kmh": wind,
            "congestion_multiplier": mult,
            "pm10": round(max(14.0, 38.0 + 36.0 * (mult - 1.0) + (11.0 if rush else 0.0) - 2.2 * precip - 0.65 * wind + diurnal), 2),
            "carbon_monoxide": round(max(180.0, 340.0 + 430.0 * (mult - 1.0) + (95.0 if rush else 0.0) - 10.0 * wind), 2),
            "nitrogen_dioxide": round(max(8.0, 18.0 + 28.0 * (mult - 1.0) + (7.5 if rush else 0.0) - 0.45 * wind), 2),
            AQ_TARGET_COLUMN: round(float(max(8.0, min(200.0, predicted_pm25))), 2),
        }
        with AQ_LOCK:
            write_path = resolve_data_write_path(AQ_DATASET_FILENAME)
            exists = write_path.exists()
            with open(write_path, mode="a", newline="", encoding="utf-8") as f:
                writer = csv.DictWriter(f, fieldnames=AQ_COLUMNS)
                if not exists:
                    writer.writeheader()
                writer.writerow(row)
    except Exception as exc:
        logger.warning("Failed logging AQ observation: %s", exc)
