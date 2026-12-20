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


def _parse_iso_timestamps(series: pd.Series) -> pd.Series:
    """Parse mixed ISO8601 timestamps (with or without microseconds) reliably in UTC."""
    try:
        return pd.to_datetime(series, format="ISO8601", utc=True, errors="coerce")
    except Exception:
        return pd.to_datetime(series, utc=True, errors="coerce")


def _disambiguate_duplicate_timestamps(df: pd.DataFrame) -> pd.DataFrame:
    """Offset any legacy duplicate hourly timestamps by +30 min per duplicate pass so every row has a unique timestamp."""
    if "timestamp" not in df.columns or not df["timestamp"].duplicated().any():
        return df
    out = df.copy()
    dup_rank = out.groupby("timestamp").cumcount()
    dup_mask = dup_rank > 0
    if dup_mask.any():
        parsed = _parse_iso_timestamps(out.loc[dup_mask, "timestamp"])
        shifted = parsed + pd.to_timedelta(dup_rank[dup_mask] * 30, unit="m")
        out.loc[dup_mask, "timestamp"] = shifted.dt.strftime("%Y-%m-%dT%H:%M:%S+00:00")
    return out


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
        ts = _parse_iso_timestamps(df["timestamp"])
        now = pd.Timestamp.now(tz="UTC")
        return {
            "total_records": int(len(df)),
            "recent_24h_records": int(max(0, (ts >= (now - pd.Timedelta(hours=24))).sum())),
            "recent_7d_records": int(max(0, (ts >= (now - pd.Timedelta(days=7))).sum())),
        }
    except Exception:
        return {"total_records": 0, "recent_24h_records": 0, "recent_7d_records": 0}


def _fetch_corridor_bundle(corridor: tuple, past_days: int = 2) -> tuple:
    _, lat, lng = corridor
    w_rows = fetch_open_meteo_historical_weather(lat=lat, lng=lng, past_days=past_days)
    aq_map = fetch_open_meteo_air_quality(lat=lat, lng=lng, past_days=past_days)
    return w_rows, aq_map


def _index_bundle_by_hour(w_rows: List[Dict[str, Any]], aq_map: Dict[int, Dict[str, Any]]) -> tuple:
    w_by_hour: Dict[datetime, Dict[str, Any]] = {}
    aq_by_hour: Dict[datetime, Dict[str, Any]] = {}
    for idx, row in enumerate(w_rows):
        try:
            dt = datetime.fromisoformat(str(row["timestamp"]))
            dt = dt.replace(tzinfo=timezone.utc) if dt.tzinfo is None else dt.astimezone(timezone.utc)
            h_dt = dt.replace(minute=0, second=0, microsecond=0)
            w_by_hour[h_dt] = row
            if idx in aq_map and "timestamp" not in aq_map[idx]:
                aq_by_hour[h_dt] = aq_map[idx]
        except Exception:
            continue
    for entry in aq_map.values():
        ts_val = entry.get("timestamp")
        if ts_val:
            try:
                dt = datetime.fromisoformat(str(ts_val))
                dt = dt.replace(tzinfo=timezone.utc) if dt.tzinfo is None else dt.astimezone(timezone.utc)
                aq_by_hour[dt.replace(minute=0, second=0, microsecond=0)] = entry
            except Exception:
                continue
    return w_by_hour, aq_by_hour


def refresh_aq_daily_data(new_rows: int = 96) -> pd.DataFrame:
    """
    Pull Open-Meteo weather & AQ across 5 Jabodetabek corridors dynamically up to today
    (automatically catching up multi-day gaps) and append deduplicated rows.
    """
    df = _disambiguate_duplicate_timestamps(ensure_aq_dataset(refresh=False))
    now = datetime.now(timezone.utc).replace(second=0, microsecond=0)

    ts_all = _parse_iso_timestamps(df["timestamp"]).dropna() if "timestamp" in df.columns else pd.Series(dtype="datetime64[ns, UTC]")
    if len(ts_all) > 0:
        day_counts = ts_all.dt.date.value_counts()
        dense_days = day_counts[day_counts >= 12].index
        dense_ts = ts_all[ts_all.dt.date.isin(dense_days)]
        last_dense_ts = dense_ts.max().to_pydatetime() if len(dense_ts) > 0 else ts_all.max().to_pydatetime()
    else:
        last_dense_ts = now - timedelta(hours=24)

    gap_hours = max(0.0, (now - last_dense_ts).total_seconds() / 3600.0)
    past_days = max(2, min(92, int(math.ceil(gap_hours / 24.0)) + 1)) if gap_hours > 24.0 else 2

    with ThreadPoolExecutor(max_workers=5) as ex:
        bundles = list(ex.map(lambda c: _fetch_corridor_bundle(c, past_days=past_days), JABODETABEK_CORRIDORS))

    rng = np.random.default_rng()
    valid_bundles = [(w_rows, aq_map) for w_rows, aq_map in bundles if w_rows]
    if not valid_bundles:
        return df

    existing_ts = set(df["timestamp"].astype(str).tolist()) if "timestamp" in df.columns else set()
    rows: List[Dict[str, Any]] = []

    if gap_hours > 24.0:
        indexed_bundles = [(_index_bundle_by_hour(w_rows, aq_map), w_rows) for w_rows, aq_map in valid_bundles]
        start_hour = max(
            (now - timedelta(days=past_days)).replace(minute=0, second=0, microsecond=0),
            (last_dense_ts + timedelta(hours=1)).replace(minute=0, second=0, microsecond=0),
        )
        end_hour = now.replace(minute=0, second=0, microsecond=0)
        cursor = start_hour
        step_idx = 0
        while cursor <= end_hour:
            for half in range(2):
                slot_ts = cursor + timedelta(minutes=half * 30)
                if slot_ts > now:
                    continue
                ts_iso = slot_ts.isoformat()
                if ts_iso in existing_ts:
                    continue
                (w_by_hour, aq_by_hour), w_fallback = indexed_bundles[step_idx % len(indexed_bundles)]
                w_row = w_by_hour.get(cursor) or w_fallback[step_idx % len(w_fallback)]
                aq_row = aq_by_hour.get(cursor)
                existing_ts.add(ts_iso)
                rows.append(build_aq_row(w_row, aq_row, rng, step_idx, ts_override=ts_iso))
                step_idx += 1
            cursor += timedelta(hours=1)
    else:
        for i in range(new_rows):
            w_rows, aq_map = valid_bundles[i % len(valid_bundles)]
            w_tail = w_rows[-24:] if len(w_rows) >= 24 else w_rows
            w_idx = i % len(w_tail)
            offset = len(w_rows) - len(w_tail) + w_idx
            slot_ts = now - timedelta(minutes=int((new_rows - i) * 15))
            ts_iso = slot_ts.isoformat()
            if ts_iso in existing_ts:
                continue
            existing_ts.add(ts_iso)
            rows.append(build_aq_row(w_tail[w_idx], aq_map.get(offset, aq_map.get(w_idx)), rng, i, ts_override=ts_iso))

    if not rows:
        return df

    new_df = pd.DataFrame(rows, columns=AQ_COLUMNS)
    updated = pd.concat([df[AQ_COLUMNS], new_df], ignore_index=True)
    updated["_sort_ts"] = _parse_iso_timestamps(updated["timestamp"])
    updated = (
        updated.drop_duplicates(subset=["timestamp"], keep="last")
        .sort_values("_sort_ts", kind="mergesort")
        .drop(columns=["_sort_ts"])
    )
    if len(updated) > MAX_AQ_ROWS:
        updated = updated.iloc[-MAX_AQ_ROWS:]
    updated = updated.reset_index(drop=True)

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
