import math
from datetime import datetime, timezone
from typing import Any, Dict, Optional
import numpy as np

FEATURE_COLUMNS = [
    "hour_of_day", "day_of_week", "is_weekend", "is_rush_hour",
    "distance_km", "free_flow_duration_sec", "route_type",
    "temperature_c", "precipitation_mm", "wind_speed_kmh",
]
TARGET_COLUMN = "congestion_multiplier"
DATASET_COLUMNS = ["timestamp", *FEATURE_COLUMNS, "weather_code", TARGET_COLUMN, "actual_duration_sec", "source"]

WEEKDAY_PROFILE = {
    0: 0.03, 1: 0.02, 2: 0.02, 3: 0.02, 4: 0.04, 5: 0.10, 6: 0.40, 7: 0.70,
    8: 0.76, 9: 0.44, 10: 0.18, 11: 0.22, 12: 0.28, 13: 0.26, 14: 0.20, 15: 0.25,
    16: 0.50, 17: 0.78, 18: 0.84, 19: 0.58, 20: 0.28, 21: 0.14, 22: 0.07, 23: 0.04,
}


def encode_route_type(route_type: Any) -> int:
    """Encode transport mode / road complexity proxy into integer IDs (0=car, 1=alt, 2=motor, 3=krl)."""
    if isinstance(route_type, (int, np.integer)):
        return int(max(0, min(3, int(route_type))))
    val = str(route_type or "").strip().lower()
    if val in {"1", "alternative", "non-toll", "secondary"}:
        return 1
    if val in {"2", "motorcycle", "motor", "bike", "shortcut"}:
        return 2
    return 3 if val in {"3", "krl", "transit", "rail", "subway"} else 0


def is_rush_hour_flag(hour_of_day: int, is_weekend: int) -> int:
    """Return 1 when hour falls within typical urban weekday rush periods."""
    return 0 if is_weekend else (1 if (6 <= hour_of_day <= 9 or 16 <= hour_of_day <= 19) else 0)


def compute_realistic_congestion_multiplier(
    hour_of_day: int, day_of_week: int, is_weekend: int, is_rush_hour: int,
    distance_km: float, free_flow_duration_sec: float, route_type: Any,
    temperature_c: float, precipitation_mm: float, wind_speed_kmh: float,
) -> float:
    """Compute realistic BPR/HCM congestion multiplier (>= 1.0) from temporal, road, and weather features."""
    hour, rt = int(max(0, min(23, hour_of_day))), encode_route_type(route_type)
    dist_km, ff_sec = max(0.5, float(distance_km)), max(60.0, float(free_flow_duration_sec))
    precip, wind, temp = max(0.0, float(precipitation_mm)), max(0.0, float(wind_speed_kmh)), float(temperature_c)

    if is_weekend:
        time_delay = 0.26 if 12 <= hour <= 20 else (0.14 if 9 <= hour < 12 else 0.05)
    else:
        time_delay = max(0.42, WEEKDAY_PROFILE.get(hour, 0.15)) if is_rush_hour else WEEKDAY_PROFILE.get(hour, 0.15)
        time_delay += 0.08 if (day_of_week == 4 and 16 <= hour <= 20) else (0.05 if (day_of_week == 0 and 6 <= hour <= 9) else 0.0)

    ff_speed = dist_km / (ff_sec / 3600.0)
    urban_complexity = 0.06 if ff_speed < 28.0 else (-0.03 if ff_speed > 55.0 else 0.0)
    mode_scale = {0: 1.0, 1: 1.08, 2: 0.74, 3: 0.82}.get(rt, 1.0)
    congestion_core = time_delay * mode_scale + (urban_complexity if time_delay >= 0.20 else 0.0)

    rain_delay = 0.0
    if precip > 0.1:
        rain_delay = min(0.68, 0.11 + 0.16 * math.log1p(precip) + 0.032 * precip)
        rain_delay = (rain_delay + min(0.18, 0.06 + 0.02 * precip)) if rt == 2 else (rain_delay * 0.72 if rt == 3 else rain_delay)

    compound = min(0.28, 0.10 + 0.025 * precip) * (0.65 if rt == 3 else 1.0) if (is_rush_hour and precip > 0.4) else 0.0
    wind_delay = min(0.10, (wind - 22.0) * 0.005) if wind > 22.0 else 0.0
    heat_delay, dist_damp = (0.02 if temp >= 34.0 else 0.0), (-0.04 if (dist_km > 25.0 and rt in (0, 1)) else 0.0)
    return round(float(max(1.0, min(2.85, 1.0 + congestion_core + rain_delay + compound + wind_delay + heat_delay + dist_damp))), 4)


def build_record_from_weather(
    weather_row: Dict[str, Any], rng: np.random.Generator, ts_override: Optional[datetime] = None,
    route_type_override: Optional[int] = None, force_rain_prob: float = 0.0,
    source: str = "bootstrap_open_meteo", noise_std: float = 0.035,
) -> Dict[str, Any]:
    """Build one labeled traffic-weather observation row using BPR simulation."""
    ts = ts_override or datetime.fromisoformat(weather_row["timestamp"])
    ts = ts.replace(tzinfo=timezone.utc) if ts.tzinfo is None else ts
    hour, dow = ts.hour, ts.weekday()
    is_weekend, is_rush = (1 if dow >= 5 else 0), is_rush_hour_flag(hour, 1 if dow >= 5 else 0)
    rt = int(route_type_override) if route_type_override is not None else int(rng.integers(0, 4))
    distance_km = round(float(rng.uniform(2.5, 42.0)), 2)
    spd_low, spd_high = {0: (32.0, 62.0), 1: (24.0, 46.0), 2: (28.0, 48.0), 3: (30.0, 50.0)}.get(rt, (28.0, 52.0))
    ff_sec = round((distance_km / float(rng.uniform(spd_low, spd_high))) * 3600.0, 1)
    temp_c, precip_mm, wind_kmh = float(weather_row.get("temperature_c", 28.0)), float(weather_row.get("precipitation_mm", 0.0)), float(weather_row.get("wind_speed_kmh", 12.0))
    w_code = int(weather_row.get("weather_code", 1))
    if precip_mm <= 0.1 and force_rain_prob > 0 and rng.random() < force_rain_prob:
        precip_mm = round(float(rng.choice([0.8, 2.4, 5.2, 9.5, 13.0]) * rng.uniform(0.85, 1.2)), 2)
        wind_kmh, temp_c = round(wind_kmh + float(rng.uniform(3.0, 11.0)), 1), round(max(21.0, temp_c - float(rng.uniform(1.5, 3.2))), 1)
        w_code = 65 if precip_mm > 6.0 else (63 if precip_mm > 2.5 else 61)
    base_mult = compute_realistic_congestion_multiplier(hour, dow, is_weekend, is_rush, distance_km, ff_sec, rt, temp_c, precip_mm, wind_kmh)
    mult = round(max(1.0, min(2.9, base_mult + float(rng.normal(0.0, noise_std)))), 4)
    return {"timestamp": ts.isoformat(), "hour_of_day": hour, "day_of_week": dow, "is_weekend": is_weekend, "is_rush_hour": is_rush, "distance_km": distance_km, "free_flow_duration_sec": ff_sec, "route_type": rt, "temperature_c": round(temp_c, 1), "precipitation_mm": round(precip_mm, 2), "wind_speed_kmh": round(wind_kmh, 1), "weather_code": w_code, TARGET_COLUMN: mult, "actual_duration_sec": round(ff_sec * mult, 1), "source": source}


_build_record_from_weather = build_record_from_weather
