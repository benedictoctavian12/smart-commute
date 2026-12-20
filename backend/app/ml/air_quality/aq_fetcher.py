import math
import threading
from datetime import datetime, timedelta, timezone
from pathlib import Path
from typing import Any, Dict, List, Optional
import httpx
import numpy as np
import pandas as pd

from app.core.logging_config import get_logger
from app.ml.congestion.bpr_simulator import compute_realistic_congestion_multiplier, is_rush_hour_flag
from app.ml.congestion.weather_fetcher import fetch_open_meteo_historical_weather
from app.ml.storage import get_data_dir, resolve_data_read_path, resolve_data_write_path

logger = get_logger(__name__)
OPEN_METEO_AQ_URL = "https://air-quality-api.open-meteo.com/v1/air-quality"
JAKARTA_LAT, JAKARTA_LNG = -6.2088, 106.8456
JABODETABEK_CORRIDORS = [
    ("Jakarta Pusat", -6.1862, 106.8340), ("Jakarta Selatan", -6.2615, 106.8106),
    ("Jakarta Barat", -6.1674, 106.7637), ("Jakarta Timur", -6.2250, 106.9004),
    ("Jakarta Utara", -6.1384, 106.8640),
]
AQ_DATASET_FILENAME = "air_quality_dataset.csv"
DATA_DIR = get_data_dir()
AQ_DATASET_PATH = DATA_DIR / AQ_DATASET_FILENAME
AQ_LOCK = threading.Lock()
AQ_FEATURE_COLUMNS = [
    "hour_of_day", "is_weekend", "is_rush_hour", "temperature_c", "precipitation_mm",
    "wind_speed_kmh", "congestion_multiplier", "pm10", "carbon_monoxide", "nitrogen_dioxide",
]
AQ_TARGET_COLUMN = "pm2_5"
AQ_COLUMNS = ["timestamp", *AQ_FEATURE_COLUMNS, AQ_TARGET_COLUMN]


def fetch_open_meteo_air_quality(
    lat: float = JAKARTA_LAT, lng: float = JAKARTA_LNG, past_days: int = 90,
) -> Dict[int, Dict[str, Any]]:
    """Fetch hourly PM2.5, PM10, CO, and NO2 up to today from Open-Meteo Air Quality API."""
    safe_past_days = max(1, min(92, int(past_days)))
    url = (
        f"{OPEN_METEO_AQ_URL}?latitude={lat}&longitude={lng}"
        f"&hourly=pm2_5,pm10,carbon_monoxide,nitrogen_dioxide&past_days={safe_past_days}&forecast_days=1&timezone=auto"
    )
    by_idx: Dict[int, Dict[str, Any]] = {}
    try:
        try:
            client = httpx.Client(transport=httpx.HTTPTransport(local_address="0.0.0.0"), timeout=8.0)
        except Exception:
            client = httpx.Client(timeout=8.0)
        with client:
            resp = client.get(url)
            if resp.status_code == 200:
                h = resp.json().get("hourly", {})
                times, pm25s, pm10s = h.get("time", []), h.get("pm2_5", []), h.get("pm10", [])
                cos, no2s = h.get("carbon_monoxide", []), h.get("nitrogen_dioxide", [])
                for i in range(len(times)):
                    p25, p10 = (pm25s[i] if i < len(pm25s) else None), (pm10s[i] if i < len(pm10s) else None)
                    co, no2 = (cos[i] if i < len(cos) else None), (no2s[i] if i < len(no2s) else None)
                    if p25 is not None and p10 is not None:
                        ts_iso = None
                        try:
                            dt = datetime.fromisoformat(str(times[i]))
                            dt = dt.replace(tzinfo=timezone.utc) if dt.tzinfo is None else dt
                            ts_iso = dt.isoformat()
                        except Exception:
                            pass
                        entry: Dict[str, Any] = {
                            "pm2_5": float(p25),
                            "pm10": float(p10),
                            "carbon_monoxide": float(co or 420.0),
                            "nitrogen_dioxide": float(no2 or 24.0),
                        }
                        if ts_iso:
                            entry["timestamp"] = ts_iso
                        by_idx[i] = entry
    except Exception as exc:
        logger.warning("Open-Meteo AQ fallback activated: %s", exc)
    return by_idx


def build_aq_row(
    w: Dict[str, Any], aq: Optional[Dict[str, float]], rng: np.random.Generator, idx: int = 0, ts_override: Optional[str] = None,
) -> Dict[str, Any]:
    """Build one labeled air quality observation row fusing weather, traffic, and AQ telemetry."""
    hour, dow = int(w["hour_of_day"]), int(w["day_of_week"])
    wknd, rush = (1 if dow >= 5 else 0), is_rush_hour_flag(hour, 1 if dow >= 5 else 0)
    temp, precip, wind = float(w["temperature_c"]), float(w["precipitation_mm"]), float(w["wind_speed_kmh"])
    mult = compute_realistic_congestion_multiplier(hour, dow, wknd, rush, 15.0, 2100.0, idx % 4, temp, precip, wind)
    diurnal = 6.0 * math.sin((hour - 5) * math.pi / 12.0)
    sim_pm10 = max(14.0, 38.0 + 36.0 * (mult - 1.0) + (11.0 if rush else 0.0) - 2.2 * precip - 0.65 * wind + diurnal)
    sim_co = max(180.0, 340.0 + 430.0 * (mult - 1.0) + (95.0 if rush else 0.0) - 10.0 * wind)
    sim_no2 = max(8.0, 18.0 + 28.0 * (mult - 1.0) + (7.5 if rush else 0.0) - 0.45 * wind)
    pm10 = round(0.55 * aq["pm10"] + 0.45 * sim_pm10, 2) if aq else round(sim_pm10 + float(rng.normal(0, 2.2)), 2)
    co = round(0.55 * aq["carbon_monoxide"] + 0.45 * sim_co, 2) if aq else round(sim_co + float(rng.normal(0, 18.0)), 2)
    no2 = round(0.55 * aq["nitrogen_dioxide"] + 0.45 * sim_no2, 2) if aq else round(sim_no2 + float(rng.normal(0, 1.5)), 2)
    base_pm25 = 0.62 * pm10 + 0.015 * co + 0.22 * no2 + 8.5 * (mult - 1.0) - 1.15 * precip - 0.28 * wind + 0.25 * max(0.0, temp - 27.0)
    base_pm25 = (0.45 * aq["pm2_5"] + 0.55 * base_pm25) if aq else base_pm25
    pm25 = round(float(max(8.0, min(185.0, base_pm25 + float(rng.normal(0, 1.6))))), 2)
    return {"timestamp": ts_override or w.get("timestamp", datetime.now(timezone.utc).isoformat()), "hour_of_day": hour, "is_weekend": wknd, "is_rush_hour": rush, "temperature_c": temp, "precipitation_mm": precip, "wind_speed_kmh": wind, "congestion_multiplier": mult, "pm10": pm10, "carbon_monoxide": co, "nitrogen_dioxide": no2, AQ_TARGET_COLUMN: pm25}


def ensure_aq_dataset(refresh: bool = False, min_rows: int = 4320) -> pd.DataFrame:
    """Load existing air_quality_dataset.csv or bootstrap 90-day baseline without overwriting."""
    read_path = resolve_data_read_path(AQ_DATASET_FILENAME)
    if not refresh and read_path.exists():
        try:
            df = pd.read_csv(read_path)
            if len(df) >= 2000 and set(AQ_COLUMNS).issubset(df.columns):
                return df
        except Exception:
            pass
    weather_rows = fetch_open_meteo_historical_weather(lat=JAKARTA_LAT, lng=JAKARTA_LNG, past_days=90)
    aq_map = fetch_open_meteo_air_quality(lat=JAKARTA_LAT, lng=JAKARTA_LNG, past_days=90)
    rng = np.random.default_rng(42)
    base_len = max(1, len(weather_rows))
    records = []
    for i in range(max(min_rows, base_len)):
        w_row = weather_rows[i % base_len]
        pass_idx = i // base_len
        ts_override = None
        if pass_idx > 0 and w_row.get("timestamp"):
            try:
                base_dt = datetime.fromisoformat(str(w_row["timestamp"]))
                base_dt = base_dt.replace(tzinfo=timezone.utc) if base_dt.tzinfo is None else base_dt
                ts_override = (base_dt + timedelta(minutes=30 * pass_idx)).isoformat()
            except Exception:
                ts_override = None
        records.append(build_aq_row(w_row, aq_map.get(i % base_len), rng, i, ts_override=ts_override))
    df = pd.DataFrame(records, columns=AQ_COLUMNS)
    with AQ_LOCK:
        write_path = resolve_data_write_path(AQ_DATASET_FILENAME, copy_if_missing=False)
        df.to_csv(write_path, index=False)
    return df
