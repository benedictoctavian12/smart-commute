import math
from datetime import datetime, timedelta, timezone
from typing import Any, Dict, List

import httpx
from app.core.config import settings
from app.core.logging_config import get_logger

logger = get_logger(__name__)


def _generate_fallback_weather_history(past_days: int = 90) -> List[Dict[str, Any]]:
    """Deterministic multi-day hourly meteorological profile used when Open-Meteo is offline."""
    now = datetime.now(timezone.utc).replace(minute=0, second=0, microsecond=0)
    total_hours = max(24, past_days * 24)
    records: List[Dict[str, Any]] = []

    for offset in range(total_hours, 0, -1):
        ts = now - timedelta(hours=offset)
        hour = ts.hour
        day_idx = offset // 24
        temp_c = 27.5 + 4.0 * math.sin((hour - 8) * math.pi / 12.0) + ((day_idx % 3) - 1) * 0.6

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

        records.append({
            "timestamp": ts.isoformat(),
            "hour_of_day": hour,
            "day_of_week": ts.weekday(),
            "temperature_c": round(temp_c, 1),
            "precipitation_mm": round(precip_mm, 2),
            "wind_speed_kmh": round(wind_kmh, 1),
            "weather_code": int(weather_code),
        })
    return records


def fetch_open_meteo_historical_weather(
    lat: float = settings.DEFAULT_DEST_LAT,
    lng: float = settings.DEFAULT_DEST_LNG,
    past_days: int = 90,
) -> List[Dict[str, Any]]:
    """Fetch hourly historical weather up to today from Open-Meteo with diurnal fallback."""
    safe_past_days = max(1, min(92, int(past_days)))
    url = (
        f"{settings.WEATHER_URL}?latitude={lat}&longitude={lng}"
        f"&past_days={safe_past_days}&forecast_days=1"
        "&hourly=temperature_2m,precipitation,wind_speed_10m,weather_code&timezone=auto"
    )
    try:
        try:
            client = httpx.Client(transport=httpx.HTTPTransport(local_address="0.0.0.0"), timeout=8.0)
        except Exception:
            client = httpx.Client(timeout=8.0)

        with client:
            resp = client.get(url)
            if resp.status_code == 200:
                hourly = resp.json().get("hourly", {})
                times = hourly.get("time", [])
                temps = hourly.get("temperature_2m", [])
                precips = hourly.get("precipitation", [])
                winds = hourly.get("wind_speed_10m", [])
                codes = hourly.get("weather_code", [])
                parsed: List[Dict[str, Any]] = []
                for idx, t_str in enumerate(times):
                    try:
                        dt = datetime.fromisoformat(t_str)
                        dt = dt.replace(tzinfo=timezone.utc) if dt.tzinfo is None else dt
                    except Exception:
                        continue
                    parsed.append({
                        "timestamp": dt.isoformat(),
                        "hour_of_day": dt.hour,
                        "day_of_week": dt.weekday(),
                        "temperature_c": float(temps[idx] if idx < len(temps) and temps[idx] is not None else 28.0),
                        "precipitation_mm": float(precips[idx] if idx < len(precips) and precips[idx] is not None else 0.0),
                        "wind_speed_kmh": float(winds[idx] if idx < len(winds) and winds[idx] is not None else 12.0),
                        "weather_code": int(codes[idx] if idx < len(codes) and codes[idx] is not None else 1),
                    })
                if len(parsed) >= 24:
                    return parsed
    except Exception as exc:
        logger.warning("Open-Meteo fallback activated: %s", exc)
    return _generate_fallback_weather_history(past_days=safe_past_days)
