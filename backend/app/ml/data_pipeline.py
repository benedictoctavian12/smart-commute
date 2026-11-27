import csv
import math
import threading
from datetime import datetime, timedelta, timezone
from pathlib import Path
from typing import Any, Dict, List, Optional

import httpx
import numpy as np
import pandas as pd

from app.core.config import settings

DATA_DIR = Path(__file__).resolve().parent / "data"
DATASET_PATH = DATA_DIR / "traffic_dataset.csv"
DATASET_LOCK = threading.Lock()

FEATURE_COLUMNS = [
    "hour_of_day",
    "day_of_week",
    "is_weekend",
    "is_rush_hour",
    "distance_km",
    "free_flow_duration_sec",
    "route_type",
    "temperature_c",
    "precipitation_mm",
    "wind_speed_kmh",
]
TARGET_COLUMN = "congestion_multiplier"
DATASET_COLUMNS = [
    "timestamp",
    *FEATURE_COLUMNS,
    "weather_code",
    TARGET_COLUMN,
    "actual_duration_sec",
    "source",
]

MAX_DATASET_ROWS = 10000
MIN_BOOTSTRAP_ROWS = 1500


def encode_route_type(route_type: Any) -> int:
    """
    Encode transport mode / road complexity proxy into integer IDs:
    0 = car / primary arterial or toll highway
    1 = alternative / secondary non-toll arterial
    2 = motorcycle / urban shortcut corridor
    3 = krl / rail transit access corridor
    """
    if isinstance(route_type, (int, np.integer)):
        return int(max(0, min(3, int(route_type))))
    if not route_type:
        return 0
    val = str(route_type).strip().lower()
    if val in {"0", "car", "arterial", "highway", "toll"}:
        return 0
    if val in {"1", "alternative", "non-toll", "secondary"}:
        return 1
    if val in {"2", "motorcycle", "motor", "bike", "shortcut"}:
        return 2
    if val in {"3", "krl", "transit", "rail", "subway"}:
        return 3
    return 0


def is_rush_hour_flag(hour_of_day: int, is_weekend: int) -> int:
    """Return 1 when hour falls within typical urban weekday rush periods."""
    if is_weekend:
        return 0
    return 1 if (6 <= hour_of_day <= 9 or 16 <= hour_of_day <= 19) else 0


def compute_realistic_congestion_multiplier(
    hour_of_day: int,
    day_of_week: int,
    is_weekend: int,
    is_rush_hour: int,
    distance_km: float,
    free_flow_duration_sec: float,
    route_type: int,
    temperature_c: float,
    precipitation_mm: float,
    wind_speed_kmh: float,
) -> float:
    """
    Compute realistic congestion multiplier (>= 1.0) driven by universal time,
    road complexity proxy, and meteorological features.
    """
    hour = int(max(0, min(23, hour_of_day)))
    rt = encode_route_type(route_type)
    dist_km = max(0.5, float(distance_km))
    ff_sec = max(60.0, float(free_flow_duration_sec))
    precip = max(0.0, float(precipitation_mm))
    wind = max(0.0, float(wind_speed_kmh))
    temp = float(temperature_c)

    # 1. Temporal congestion profile
    if is_weekend:
        if 12 <= hour <= 20:
            time_delay = 0.26
        elif 9 <= hour < 12:
            time_delay = 0.14
        else:
            time_delay = 0.05
    else:
        hourly_weekday_profile = {
            0: 0.03,
            1: 0.02,
            2: 0.02,
            3: 0.02,
            4: 0.04,
            5: 0.10,
            6: 0.40,
            7: 0.70,
            8: 0.76,
            9: 0.44,
            10: 0.18,
            11: 0.22,
            12: 0.28,
            13: 0.26,
            14: 0.20,
            15: 0.25,
            16: 0.50,
            17: 0.78,
            18: 0.84,
            19: 0.58,
            20: 0.28,
            21: 0.14,
            22: 0.07,
            23: 0.04,
        }
        time_delay = hourly_weekday_profile.get(hour, 0.15)
        if is_rush_hour and time_delay < 0.38:
            time_delay = 0.42

    # Subtle Friday evening surge vs Monday morning
    if not is_weekend and day_of_week == 4 and 16 <= hour <= 20:
        time_delay += 0.08
    elif not is_weekend and day_of_week == 0 and 6 <= hour <= 9:
        time_delay += 0.05

    # 2. Road complexity & mode sensitivity
    free_flow_speed_kmh = dist_km / (ff_sec / 3600.0)
    urban_complexity = 0.06 if free_flow_speed_kmh < 28.0 else (-0.03 if free_flow_speed_kmh > 55.0 else 0.0)

    if rt == 0:
        # Primary arterial / highway car
        mode_time_scale = 1.0
    elif rt == 1:
        # Non-toll secondary arterial (more traffic lights)
        mode_time_scale = 1.08
    elif rt == 2:
        # Motorcycle weaves more easily in dry congestion
        mode_time_scale = 0.74
    else:
        # Rail/transit access corridor (only first/last mile road exposed)
        mode_time_scale = 0.82

    congestion_core = time_delay * mode_time_scale
    if time_delay >= 0.20:
        congestion_core += urban_complexity

    # 3. Weather slowdown (rain, wind, heat)
    rain_delay = 0.0
    if precip > 0.1:
        rain_delay = min(0.68, 0.11 + 0.16 * math.log1p(precip) + 0.032 * precip)
        # Motorcycle suffers extra slowdown during wet/heavy rain
        if rt == 2:
            rain_delay += min(0.18, 0.06 + 0.02 * precip)
        # Transit access legs suffer less overall slowdown
        elif rt == 3:
            rain_delay *= 0.72

    # Compound rush-hour + rain interaction
    compound_delay = 0.0
    if is_rush_hour and precip > 0.4:
        compound_delay = min(0.28, 0.10 + 0.025 * precip)
        if rt == 3:
            compound_delay *= 0.65

    wind_delay = min(0.10, (wind - 22.0) * 0.005) if wind > 22.0 else 0.0
    heat_delay = 0.02 if temp >= 34.0 else 0.0

    # Longer highway corridors average out localized bottlenecks slightly
    distance_dampening = -0.04 if (dist_km > 25.0 and rt in (0, 1)) else 0.0

    multiplier = 1.0 + congestion_core + rain_delay + compound_delay + wind_delay + heat_delay + distance_dampening
    return round(float(max(1.0, min(2.85, multiplier))), 4)


def _generate_fallback_weather_history(past_days: int = 14) -> List[Dict[str, Any]]:
    """Deterministic multi-day hourly meteorological profile used when Open-Meteo is offline."""
    now = datetime.now(timezone.utc).replace(minute=0, second=0, microsecond=0)
    total_hours = max(24, past_days * 24)
    records: List[Dict[str, Any]] = []

    for offset in range(total_hours, 0, -1):
        ts = now - timedelta(hours=offset)
        hour = ts.hour
        day_idx = offset // 24

        # Diurnal tropical temperature curve (24C night to 32.5C afternoon)
        temp_c = 27.5 + 4.0 * math.sin((hour - 8) * math.pi / 12.0) + ((day_idx % 3) - 1) * 0.6

        # Periodic afternoon/evening showers and occasional heavy rain storms
        precip_mm = 0.0
        weather_code = 1 if 6 <= hour <= 18 else 0
        if (day_idx % 3 == 1 and 14 <= hour <= 19) or (day_idx % 5 == 2 and 7 <= hour <= 9):
            precip_mm = round(1.8 + 3.2 * abs(math.sin(hour * 0.7 + day_idx)), 2)
            weather_code = 63 if precip_mm > 3.5 else 61
        elif day_idx % 4 == 0 and 16 <= hour <= 18:
            precip_mm = round(6.5 + 4.5 * abs(math.cos(hour + day_idx)), 2)
            weather_code = 65
        elif day_idx % 2 == 0 and hour in (13, 20):
            precip_mm = 0.6
            weather_code = 51

        wind_kmh = round(9.5 + 4.5 * abs(math.sin((hour + day_idx) * 0.5)) + (precip_mm * 1.1), 1)
        if precip_mm > 0:
            temp_c -= min(2.5, precip_mm * 0.25)

        records.append(
            {
                "timestamp": ts.isoformat(),
                "hour_of_day": hour,
                "day_of_week": ts.weekday(),
                "temperature_c": round(temp_c, 1),
                "precipitation_mm": round(precip_mm, 2),
                "wind_speed_kmh": round(wind_kmh, 1),
                "weather_code": int(weather_code),
            }
        )

    return records


def fetch_open_meteo_historical_weather(
    lat: float = settings.DEFAULT_DEST_LAT,
    lng: float = settings.DEFAULT_DEST_LNG,
    past_days: int = 14,
) -> List[Dict[str, Any]]:
    """
    Fetch historical + recent hourly weather from Open-Meteo API, falling back cleanly
    to deterministic meteorological patterns if the network is unreachable.
    """
    url = (
        f"{settings.WEATHER_URL}?latitude={lat}&longitude={lng}"
        f"&past_days={past_days}&forecast_days=1"
        "&hourly=temperature_2m,precipitation,wind_speed_10m,weather_code&timezone=auto"
    )
    try:
        try:
            transport = httpx.HTTPTransport(local_address="0.0.0.0")
            client = httpx.Client(transport=transport, timeout=4.0)
        except Exception:
            client = httpx.Client(timeout=4.0)

        with client:
            resp = client.get(url)
            if resp.status_code == 200:
                payload = resp.json()
                hourly = payload.get("hourly", {})
                times = hourly.get("time", [])
                temps = hourly.get("temperature_2m", [])
                precips = hourly.get("precipitation", [])
                winds = hourly.get("wind_speed_10m", [])
                codes = hourly.get("weather_code", [])

                parsed: List[Dict[str, Any]] = []
                for idx, t_str in enumerate(times):
                    try:
                        dt = datetime.fromisoformat(t_str)
                        if dt.tzinfo is None:
                            dt = dt.replace(tzinfo=timezone.utc)
                    except Exception:
                        continue

                    parsed.append(
                        {
                            "timestamp": dt.isoformat(),
                            "hour_of_day": dt.hour,
                            "day_of_week": dt.weekday(),
                            "temperature_c": float(temps[idx] if idx < len(temps) and temps[idx] is not None else 28.0),
                            "precipitation_mm": float(precips[idx] if idx < len(precips) and precips[idx] is not None else 0.0),
                            "wind_speed_kmh": float(winds[idx] if idx < len(winds) and winds[idx] is not None else 12.0),
                            "weather_code": int(codes[idx] if idx < len(codes) and codes[idx] is not None else 1),
                        }
                    )
                if len(parsed) >= 24:
                    return parsed
    except Exception as exc:
        print(f"[ML DataPipeline] Open-Meteo fetch fallback activated: {exc}")

    return _generate_fallback_weather_history(past_days=past_days)


def _build_record_from_weather(
    weather_row: Dict[str, Any],
    rng: np.random.Generator,
    ts_override: Optional[datetime] = None,
    route_type_override: Optional[int] = None,
    force_rain_prob: float = 0.0,
    source: str = "bootstrap_open_meteo",
    noise_std: float = 0.035,
) -> Dict[str, Any]:
    """Build one labeled traffic-weather observation row."""
    if ts_override is not None:
        ts = ts_override
    else:
        ts = datetime.fromisoformat(weather_row["timestamp"])
        if ts.tzinfo is None:
            ts = ts.replace(tzinfo=timezone.utc)

    hour = ts.hour
    dow = ts.weekday()
    is_weekend = 1 if dow >= 5 else 0
    is_rush = is_rush_hour_flag(hour, is_weekend)

    rt = int(route_type_override) if route_type_override is not None else int(rng.integers(0, 4))
    distance_km = round(float(rng.uniform(2.5, 42.0)), 2)

    # Free-flow speed ranges by route complexity
    base_speeds = {0: (32.0, 62.0), 1: (24.0, 46.0), 2: (28.0, 48.0), 3: (30.0, 50.0)}
    spd_low, spd_high = base_speeds.get(rt, (28.0, 52.0))
    ff_speed = float(rng.uniform(spd_low, spd_high))
    free_flow_duration_sec = round((distance_km / ff_speed) * 3600.0, 1)

    temp_c = float(weather_row.get("temperature_c", 28.0))
    precip_mm = float(weather_row.get("precipitation_mm", 0.0))
    wind_kmh = float(weather_row.get("wind_speed_kmh", 12.0))
    w_code = int(weather_row.get("weather_code", 1))

    # Ensure sufficient rainy training examples even if Open-Meteo past_days was sunny
    if precip_mm <= 0.1 and force_rain_prob > 0 and rng.random() < force_rain_prob:
        precip_mm = round(float(rng.choice([0.8, 2.4, 5.2, 9.5, 13.0]) * rng.uniform(0.85, 1.2)), 2)
        wind_kmh = round(wind_kmh + float(rng.uniform(3.0, 11.0)), 1)
        temp_c = round(max(21.0, temp_c - float(rng.uniform(1.5, 3.2))), 1)
        w_code = 65 if precip_mm > 6.0 else (63 if precip_mm > 2.5 else 61)

    base_mult = compute_realistic_congestion_multiplier(
        hour_of_day=hour,
        day_of_week=dow,
        is_weekend=is_weekend,
        is_rush_hour=is_rush,
        distance_km=distance_km,
        free_flow_duration_sec=free_flow_duration_sec,
        route_type=rt,
        temperature_c=temp_c,
        precipitation_mm=precip_mm,
        wind_speed_kmh=wind_kmh,
    )
    noisy_mult = max(1.0, min(2.9, base_mult + float(rng.normal(0.0, noise_std))))
    congestion_multiplier = round(noisy_mult, 4)
    actual_duration_sec = round(free_flow_duration_sec * congestion_multiplier, 1)

    return {
        "timestamp": ts.isoformat(),
        "hour_of_day": hour,
        "day_of_week": dow,
        "is_weekend": is_weekend,
        "is_rush_hour": is_rush,
        "distance_km": distance_km,
        "free_flow_duration_sec": free_flow_duration_sec,
        "route_type": rt,
        "temperature_c": round(temp_c, 1),
        "precipitation_mm": round(precip_mm, 2),
        "wind_speed_kmh": round(wind_kmh, 1),
        "weather_code": w_code,
        TARGET_COLUMN: congestion_multiplier,
        "actual_duration_sec": actual_duration_sec,
        "source": source,
    }


def generate_bootstrap_dataset(
    min_rows: int = 1800,
    lat: float = settings.DEFAULT_DEST_LAT,
    lng: float = settings.DEFAULT_DEST_LNG,
) -> pd.DataFrame:
    """
    Generate realistic baseline dataset (>= 1,500 rows) combining Open-Meteo hourly
    weather records with universal traffic-time-route profiles, saved to CSV.
    """
    DATA_DIR.mkdir(parents=True, exist_ok=True)
    rng = np.random.default_rng(42)
    weather_history = fetch_open_meteo_historical_weather(lat=lat, lng=lng, past_days=21)
    now = datetime.now(timezone.utc)

    rows: List[Dict[str, Any]] = []
    n_target = max(MIN_BOOTSTRAP_ROWS, min_rows)

    # 1. Cover the past 30 days evenly across all hours, weekdays, route types, and weather regimes
    for idx in range(n_target):
        w_row = weather_history[idx % len(weather_history)]
        if idx < 120:
            # Ensure rich recent 24-hour records
            age_hours = float(rng.uniform(0.1, 23.5))
            ts = now - timedelta(hours=age_hours)
        elif idx < 480:
            # Ensure strong 7-day window coverage
            age_hours = float(rng.uniform(24.0, 167.5))
            ts = now - timedelta(hours=age_hours)
        else:
            age_hours = float(rng.uniform(168.0, 24.0 * 29.5))
            ts = now - timedelta(hours=age_hours)

        rt = idx % 4
        rows.append(
            _build_record_from_weather(
                weather_row=w_row,
                rng=rng,
                ts_override=ts,
                route_type_override=rt,
                force_rain_prob=0.28,
                source="bootstrap_open_meteo",
                noise_std=0.035,
            )
        )

    df = pd.DataFrame(rows, columns=DATASET_COLUMNS)
    df = df.sort_values("timestamp").reset_index(drop=True)
    with DATASET_LOCK:
        df.to_csv(DATASET_PATH, index=False)
    return df


def ensure_dataset_ready() -> pd.DataFrame:
    """Load existing dataset if ready (>= 1,500 rows), otherwise bootstrap it."""
    DATA_DIR.mkdir(parents=True, exist_ok=True)
    if DATASET_PATH.exists():
        try:
            df = pd.read_csv(DATASET_PATH)
            required_cols = set(DATASET_COLUMNS)
            if len(df) >= MIN_BOOTSTRAP_ROWS and required_cols.issubset(df.columns):
                return df
        except Exception as exc:
            print(f"[ML DataPipeline] Failed reading existing dataset, regenerating: {exc}")
    return generate_bootstrap_dataset(min_rows=1800)


def refresh_daily_weather_data(
    lat: float = settings.DEFAULT_DEST_LAT,
    lng: float = settings.DEFAULT_DEST_LNG,
) -> pd.DataFrame:
    """
    Pull latest 24-hour meteorological observations from Open-Meteo and append new
    traffic-weather records to keep the model synced with recent conditions.
    """
    df = ensure_dataset_ready()
    recent_weather = fetch_open_meteo_historical_weather(lat=lat, lng=lng, past_days=2)
    tail_weather = recent_weather[-24:] if len(recent_weather) >= 24 else recent_weather

    rng = np.random.default_rng()
    now = datetime.now(timezone.utc)
    new_rows: List[Dict[str, Any]] = []

    for i in range(48):
        w_row = tail_weather[i % len(tail_weather)]
        ts = now - timedelta(minutes=int((48 - i) * 25))
        new_rows.append(
            _build_record_from_weather(
                weather_row=w_row,
                rng=rng,
                ts_override=ts,
                route_type_override=i % 4,
                force_rain_prob=0.18,
                source="daily_weather_sync",
                noise_std=0.035,
            )
        )

    updated_df = pd.concat([df, pd.DataFrame(new_rows, columns=DATASET_COLUMNS)], ignore_index=True)
    if len(updated_df) > MAX_DATASET_ROWS:
        updated_df = updated_df.iloc[-MAX_DATASET_ROWS:].reset_index(drop=True)

    with DATASET_LOCK:
        updated_df.to_csv(DATASET_PATH, index=False)

    return updated_df


def log_route_observation(
    hour_of_day: int,
    day_of_week: int,
    distance_km: float,
    free_flow_duration_sec: float,
    route_type: Any,
    temperature_c: float,
    precipitation_mm: float,
    wind_speed_kmh: float = 12.0,
    weather_code: int = 1,
    congestion_multiplier: Optional[float] = None,
    source: str = "live_telemetry",
) -> None:
    """
    Thread-safe append of a single route simulation/preview observation into traffic_dataset.csv
    for ongoing 24-hour scheduled retraining.
    """
    try:
        ensure_dataset_ready()
        hour = int(max(0, min(23, hour_of_day)))
        dow = int(max(0, min(6, day_of_week)))
        is_weekend = 1 if dow >= 5 else 0
        is_rush = is_rush_hour_flag(hour, is_weekend)
        rt = encode_route_type(route_type)
        dist = round(max(0.2, float(distance_km)), 2)
        ff_sec = round(max(60.0, float(free_flow_duration_sec)), 1)
        temp = round(float(temperature_c), 1)
        precip = round(max(0.0, float(precipitation_mm)), 2)
        wind = round(max(0.0, float(wind_speed_kmh)), 1)

        if congestion_multiplier is None:
            mult = compute_realistic_congestion_multiplier(
                hour_of_day=hour,
                day_of_week=dow,
                is_weekend=is_weekend,
                is_rush_hour=is_rush,
                distance_km=dist,
                free_flow_duration_sec=ff_sec,
                route_type=rt,
                temperature_c=temp,
                precipitation_mm=precip,
                wind_speed_kmh=wind,
            )
        else:
            mult = round(float(max(1.0, min(2.9, congestion_multiplier))), 4)

        row = {
            "timestamp": datetime.now(timezone.utc).isoformat(),
            "hour_of_day": hour,
            "day_of_week": dow,
            "is_weekend": is_weekend,
            "is_rush_hour": is_rush,
            "distance_km": dist,
            "free_flow_duration_sec": ff_sec,
            "route_type": rt,
            "temperature_c": temp,
            "precipitation_mm": precip,
            "wind_speed_kmh": wind,
            "weather_code": int(weather_code),
            TARGET_COLUMN: mult,
            "actual_duration_sec": round(ff_sec * mult, 1),
            "source": source,
        }

        with DATASET_LOCK:
            file_exists = DATASET_PATH.exists()
            with open(DATASET_PATH, mode="a", newline="", encoding="utf-8") as f:
                writer = csv.DictWriter(f, fieldnames=DATASET_COLUMNS)
                if not file_exists:
                    writer.writeheader()
                writer.writerow(row)
    except Exception as exc:
        print(f"[ML DataPipeline] Failed to log route observation: {exc}")


def get_dataset_counts(df: Optional[pd.DataFrame] = None) -> Dict[str, int]:
    """Compute total, last-24h, and last-7d record counts from traffic_dataset.csv."""
    try:
        if df is None:
            if not DATASET_PATH.exists():
                return {"total_records": 0, "recent_24h_records": 0, "recent_7d_records": 0}
            with DATASET_LOCK:
                df = pd.read_csv(DATASET_PATH)

        total = int(len(df))
        if total == 0 or "timestamp" not in df.columns:
            return {"total_records": total, "recent_24h_records": 0, "recent_7d_records": 0}

        ts_series = pd.to_datetime(df["timestamp"], utc=True, errors="coerce")
        now = pd.Timestamp.now(tz="UTC")
        recent_24h = int((ts_series >= (now - pd.Timedelta(hours=24))).sum())
        recent_7d = int((ts_series >= (now - pd.Timedelta(days=7))).sum())
        return {
            "total_records": total,
            "recent_24h_records": recent_24h,
            "recent_7d_records": recent_7d,
        }
    except Exception as exc:
        print(f"[ML DataPipeline] Failed counting records: {exc}")
        return {"total_records": 0, "recent_24h_records": 0, "recent_7d_records": 0}
