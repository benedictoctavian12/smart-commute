import csv
import math
import threading
from datetime import datetime, timedelta, timezone
from pathlib import Path
from typing import Any, Dict, List, Optional
import numpy as np
import pandas as pd

from app.core.config import settings
from app.core.logging_config import get_logger
from app.ml.congestion.bpr_simulator import (
    DATASET_COLUMNS, TARGET_COLUMN, build_record_from_weather,
    compute_realistic_congestion_multiplier, encode_route_type, is_rush_hour_flag,
)
from app.ml.congestion.weather_fetcher import fetch_open_meteo_historical_weather
from app.ml.storage import get_data_dir, resolve_data_read_path, resolve_data_write_path

logger = get_logger(__name__)
DATASET_FILENAME = "traffic_dataset.csv"
DATA_DIR = get_data_dir()
DATASET_PATH, DATASET_LOCK = DATA_DIR / DATASET_FILENAME, threading.Lock()
MIN_BOOTSTRAP_ROWS, MAX_DATASET_ROWS = 7500, 50000


def generate_bootstrap_dataset(min_rows: int = 8000, lat: float = settings.DEFAULT_DEST_LAT, lng: float = settings.DEFAULT_DEST_LNG) -> pd.DataFrame:
    """Generate realistic 90-day baseline dataset (>= 7,500 rows, default 8,000) saved to CSV."""
    rng, now = np.random.default_rng(42), datetime.now(timezone.utc)
    weather_history = fetch_open_meteo_historical_weather(lat=lat, lng=lng, past_days=90)
    rows = []
    for idx in range(max(MIN_BOOTSTRAP_ROWS, min_rows)):
        age_h = float(rng.uniform(0.1, 23.5) if idx < 320 else (rng.uniform(24.0, 167.5) if idx < 1200 else rng.uniform(168.0, 24.0 * 89.5)))
        rows.append(build_record_from_weather(weather_history[idx % len(weather_history)], rng, now - timedelta(hours=age_h), idx % 4, 0.28, "bootstrap_open_meteo_90d", 0.035))
    df = pd.DataFrame(rows, columns=DATASET_COLUMNS).sort_values("timestamp").reset_index(drop=True)
    with DATASET_LOCK:
        write_path = resolve_data_write_path(DATASET_FILENAME, copy_if_missing=False)
        df.to_csv(write_path, index=False)
    return df


def ensure_dataset_ready() -> pd.DataFrame:
    """Load existing dataset if ready (>= 7,500 rows), otherwise bootstrap 8,000 rows."""
    read_path = resolve_data_read_path(DATASET_FILENAME)
    if read_path.exists():
        try:
            df = pd.read_csv(read_path)
            if len(df) >= MIN_BOOTSTRAP_ROWS and set(DATASET_COLUMNS).issubset(df.columns):
                return df
        except Exception as exc:
            logger.warning("Failed reading dataset, regenerating: %s", exc)
    return generate_bootstrap_dataset(min_rows=8000)


def _parse_iso_timestamps(series: pd.Series) -> pd.Series:
    """Parse mixed ISO8601 timestamps (with or without microseconds) reliably in UTC."""
    try:
        return pd.to_datetime(series, format="ISO8601", utc=True, errors="coerce")
    except Exception:
        return pd.to_datetime(series, utc=True, errors="coerce")


def _index_weather_by_hour(weather_rows: List[Dict[str, Any]]) -> Dict[datetime, Dict[str, Any]]:
    indexed: Dict[datetime, Dict[str, Any]] = {}
    for row in weather_rows:
        try:
            dt = datetime.fromisoformat(str(row["timestamp"]))
            dt = dt.replace(tzinfo=timezone.utc) if dt.tzinfo is None else dt.astimezone(timezone.utc)
            indexed[dt.replace(minute=0, second=0, microsecond=0)] = row
        except Exception:
            continue
    return indexed


def refresh_daily_weather_data(lat: float = settings.DEFAULT_DEST_LAT, lng: float = settings.DEFAULT_DEST_LNG) -> pd.DataFrame:
    """
    Pull historical weather from Open-Meteo dynamically up to today (catching up any
    multi-day gap since the last sync) and append deduplicated BPR traffic-weather rows.
    """
    df = ensure_dataset_ready()
    now = datetime.now(timezone.utc).replace(second=0, microsecond=0)

    ts_all = _parse_iso_timestamps(df["timestamp"]) if "timestamp" in df.columns else pd.Series(dtype="datetime64[ns, UTC]")
    sync_mask = df["source"].isin(["daily_weather_sync", "bootstrap_open_meteo_90d"]) if "source" in df.columns else pd.Series(True, index=df.index)
    sync_ts = ts_all[sync_mask].dropna() if len(ts_all) > 0 else ts_all
    last_sync_ts = sync_ts.max().to_pydatetime() if len(sync_ts) > 0 else (ts_all.dropna().max().to_pydatetime() if len(ts_all.dropna()) > 0 else now - timedelta(hours=24))

    gap_hours = max(0.0, (now - last_sync_ts).total_seconds() / 3600.0)
    rng = np.random.default_rng()
    existing_ts = set(df["timestamp"].astype(str).tolist()) if "timestamp" in df.columns else set()
    new_rows: List[Dict[str, Any]] = []

    if gap_hours > 24.0:
        past_days = max(2, min(92, int(math.ceil(gap_hours / 24.0)) + 1))
        recent = fetch_open_meteo_historical_weather(lat=lat, lng=lng, past_days=past_days)
        if not recent:
            return df

        weather_by_hour = _index_weather_by_hour(recent)
        start_hour = max(
            (now - timedelta(days=past_days)).replace(minute=0, second=0, microsecond=0),
            (last_sync_ts + timedelta(hours=1)).replace(minute=0, second=0, microsecond=0),
        )
        end_hour = now.replace(minute=0, second=0, microsecond=0)
        cursor = start_hour
        fallback_idx = 0
        while cursor <= end_hour:
            w_row = weather_by_hour.get(cursor) or recent[fallback_idx % len(recent)]
            for q in range(4):
                slot_ts = cursor + timedelta(minutes=q * 15)
                if slot_ts > now:
                    continue
                ts_iso = slot_ts.isoformat()
                if ts_iso in existing_ts:
                    continue
                existing_ts.add(ts_iso)
                new_rows.append(
                    build_record_from_weather(
                        w_row, rng, slot_ts, q % 4, 0.18, "daily_weather_sync", 0.035
                    )
                )
            cursor += timedelta(hours=1)
            fallback_idx += 1
    else:
        recent = fetch_open_meteo_historical_weather(lat=lat, lng=lng, past_days=2)
        tail = recent[-24:] if len(recent) >= 24 else recent
        if not tail:
            return df
        for i in range(96):
            slot_ts = now - timedelta(minutes=int((96 - i) * 15))
            ts_iso = slot_ts.isoformat()
            if ts_iso in existing_ts:
                continue
            existing_ts.add(ts_iso)
            new_rows.append(
                build_record_from_weather(
                    tail[i % len(tail)], rng, slot_ts, i % 4, 0.18, "daily_weather_sync", 0.035
                )
            )

    if not new_rows:
        return df

    updated = pd.concat([df[DATASET_COLUMNS], pd.DataFrame(new_rows, columns=DATASET_COLUMNS)], ignore_index=True)
    updated["_sort_ts"] = _parse_iso_timestamps(updated["timestamp"])
    updated = (
        updated.drop_duplicates(subset=["timestamp"], keep="last")
        .sort_values("_sort_ts", kind="mergesort")
        .drop(columns=["_sort_ts"])
        .iloc[-MAX_DATASET_ROWS:]
        .reset_index(drop=True)
    )
    with DATASET_LOCK:
        write_path = resolve_data_write_path(DATASET_FILENAME)
        updated.to_csv(write_path, index=False)
    return updated


def log_route_observation(
    hour_of_day: int, day_of_week: int, distance_km: float, free_flow_duration_sec: float,
    route_type: Any, temperature_c: float, precipitation_mm: float, wind_speed_kmh: float = 12.0,
    weather_code: int = 1, congestion_multiplier: Optional[float] = None, source: str = "live_telemetry",
) -> None:
    """Thread-safe append of a route observation into traffic_dataset.csv."""
    try:
        ensure_dataset_ready()
        h, dow = int(max(0, min(23, hour_of_day))), int(max(0, min(6, day_of_week)))
        wknd, rt = (1 if dow >= 5 else 0), encode_route_type(route_type)
        rush, dist, ff = is_rush_hour_flag(h, wknd), round(max(0.2, float(distance_km)), 2), round(max(60.0, float(free_flow_duration_sec)), 1)
        temp, precip, wind = round(float(temperature_c), 1), round(max(0.0, float(precipitation_mm)), 2), round(max(0.0, float(wind_speed_kmh)), 1)
        mult = round(float(max(1.0, min(2.9, congestion_multiplier))), 4) if congestion_multiplier is not None else compute_realistic_congestion_multiplier(h, dow, wknd, rush, dist, ff, rt, temp, precip, wind)
        row = {"timestamp": datetime.now(timezone.utc).isoformat(), "hour_of_day": h, "day_of_week": dow, "is_weekend": wknd, "is_rush_hour": rush, "distance_km": dist, "free_flow_duration_sec": ff, "route_type": rt, "temperature_c": temp, "precipitation_mm": precip, "wind_speed_kmh": wind, "weather_code": int(weather_code), TARGET_COLUMN: mult, "actual_duration_sec": round(ff * mult, 1), "source": source}
        with DATASET_LOCK:
            write_path = resolve_data_write_path(DATASET_FILENAME)
            exists = write_path.exists()
            with open(write_path, mode="a", newline="", encoding="utf-8") as f:
                writer = csv.DictWriter(f, fieldnames=DATASET_COLUMNS)
                if not exists:
                    writer.writeheader()
                writer.writerow(row)
    except Exception as exc:
        logger.warning("Failed logging route observation: %s", exc)


def get_dataset_counts(df: Optional[pd.DataFrame] = None) -> Dict[str, int]:
    """Compute total, last-24h, and last-7d record counts from traffic_dataset.csv."""
    try:
        read_path = resolve_data_read_path(DATASET_FILENAME)
        if df is None and read_path.exists():
            with DATASET_LOCK:
                df = pd.read_csv(read_path)
        if df is None or len(df) == 0 or "timestamp" not in df.columns:
            return {"total_records": 0 if df is None else len(df), "recent_24h_records": 0, "recent_7d_records": 0}
        ts, now = _parse_iso_timestamps(df["timestamp"]), pd.Timestamp.now(tz="UTC")
        return {"total_records": int(len(df)), "recent_24h_records": int((ts >= (now - pd.Timedelta(hours=24))).sum()), "recent_7d_records": int((ts >= (now - pd.Timedelta(days=7))).sum())}
    except Exception:
        return {"total_records": 0, "recent_24h_records": 0, "recent_7d_records": 0}
