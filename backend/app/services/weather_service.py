from datetime import date, datetime
from typing import Any, Dict, Optional, Tuple
import httpx

from app.core.config import settings

MAX_FORECAST_HORIZON_DAYS = 16


def _parse_departure_hour(departure_time: Optional[str]) -> Optional[int]:
    if not departure_time:
        return None
    parts = str(departure_time).strip().split(":")
    if not parts:
        return None
    try:
        hour = int(parts[0])
        if 0 <= hour <= 23:
            return hour
    except (ValueError, TypeError):
        return None
    return None


def parse_planned_date(planned_date: Optional[str]) -> Optional[date]:
    """Parse YYYY-MM-DD date string safely; returns None if missing or invalid."""
    if not planned_date:
        return None
    raw = str(planned_date).strip()
    if len(raw) >= 10:
        raw = raw[:10]
    try:
        return datetime.strptime(raw, "%Y-%m-%d").date()
    except (ValueError, TypeError):
        return None


def classify_weather_condition(weather_code: Optional[int], rain_mm: Optional[float]) -> str:
    """Map WMO weather code and precipitation (mm) to a specific Indonesian label."""
    code = int(weather_code) if weather_code is not None else -1
    rain = max(0.0, float(rain_mm or 0.0))

    if code in (95, 96, 99) or rain >= 10.0:
        return "Hujan Lebat / Badai"
    if code in (65, 82) or rain >= 7.5:
        return "Hujan Lebat"
    if code in (63, 81) or rain >= 2.5:
        return "Hujan Sedang"
    if code in (51, 53, 55, 56, 57, 61, 66, 67, 80) or rain > 0.1:
        return "Gerimis / Hujan Ringan"
    if code in (45, 48):
        return "Berkabut"
    if code == 3:
        return "Berawan / Mendung"
    if code in (1, 2):
        return "Berawan Sebagian"
    if code == 0:
        return "Cerah"
    return "Berawan Sebagian"


def _extract_hourly_slot(
    hourly: Dict[str, Any],
    target_hour: Optional[int],
    current_time_iso: Optional[str] = None,
    target_date_iso: Optional[str] = None,
) -> Optional[Tuple[int, str]]:
    """Find the hourly forecast index matching target_date_iso and target_hour."""
    if target_hour is None or not isinstance(hourly, dict):
        return None
    times = hourly.get("time")
    if not isinstance(times, list) or not times:
        return None

    target_suffix = f"T{target_hour:02d}:00"

    # 1. Exact target date + hour match when planned_date is specified
    if target_date_iso:
        preferred_prefix = f"{target_date_iso}{target_suffix}"
        for idx, ts in enumerate(times):
            if str(ts).startswith(preferred_prefix):
                return idx, str(ts)

    # 2. Current date + hour match when no explicit target date was matched
    current_date = None
    if isinstance(current_time_iso, str) and "T" in current_time_iso:
        current_date = current_time_iso.split("T", 1)[0]

    if current_date and not target_date_iso:
        preferred_prefix = f"{current_date}{target_suffix}"
        for idx, ts in enumerate(times):
            if str(ts).startswith(preferred_prefix):
                return idx, str(ts)

    # 3. Fallback to first matching hour in forecast window
    for idx, ts in enumerate(times):
        if target_suffix in str(ts):
            return idx, str(ts)
    return None


def _safe_list_float(values: Any, idx: int, default: float) -> float:
    if not isinstance(values, list) or idx >= len(values):
        return default
    raw = values[idx]
    if raw is None:
        return default
    try:
        return float(raw)
    except (TypeError, ValueError):
        return default


def _safe_list_int(values: Any, idx: int, default: int) -> int:
    if not isinstance(values, list) or idx >= len(values):
        return default
    raw = values[idx]
    if raw is None:
        return default
    try:
        return int(raw)
    except (TypeError, ValueError):
        return default


class WeatherService:
    @staticmethod
    async def get_live_weather(
        lat: float,
        lng: float,
        departure_time: Optional[str] = None,
        planned_date: Optional[str] = None,
        reference_date: Optional[date] = None,
    ) -> Dict[str, Any]:
        target_hour = _parse_departure_hour(departure_time)
        parsed_date = parse_planned_date(planned_date)
        today = reference_date or date.today()
        target_date_iso = parsed_date.isoformat() if parsed_date else None
        hour_label = f"{target_hour:02d}:00" if target_hour is not None else None

        delta_days = (parsed_date - today).days if parsed_date else 0

        # Tanggal di luar jangkauan prakiraan Open-Meteo (~16 hari ke depan) atau sudah lewat
        if parsed_date is not None and (delta_days > MAX_FORECAST_HORIZON_DAYS or delta_days < 0):
            is_future_long_range = delta_days > MAX_FORECAST_HORIZON_DAYS
            return {
                "temp": 28.0,
                "precipitation": 0.0,
                "rain_mm": 0.0,
                "wind_speed": 11.0,
                "weather_code": 2,
                "is_raining": False,
                "condition": "Estimasi Normal",
                "forecast_hour": hour_label,
                "forecast_date": target_date_iso,
                "forecast_time": f"{target_date_iso}T{hour_label}" if hour_label else target_date_iso,
                "source": "long_range_estimate" if is_future_long_range else "past_date_estimate",
                "forecast_mode": "long_range" if is_future_long_range else "past_date",
                "is_estimated": True,
                "is_fallback": True,
                "forecast_note": (
                    "Cuaca di luar rentang prakiraan ~16 hari; memakai estimasi kondisi normal."
                    if is_future_long_range
                    else "Tanggal telah berlalu; memakai estimasi kondisi normal."
                ),
            }

        # Open-Meteo supports forecast_days up to 16 (and start_date/end_date within horizon)
        if parsed_date is not None and delta_days >= 1:
            forecast_days = min(16, max(2, delta_days + 1))
            if delta_days == MAX_FORECAST_HORIZON_DAYS:
                date_query = f"&start_date={target_date_iso}&end_date={target_date_iso}"
            else:
                date_query = f"&forecast_days={forecast_days}"
        else:
            date_query = "&forecast_days=2"

        url = (
            f"{settings.WEATHER_URL}?latitude={lat}&longitude={lng}"
            "&current=temperature_2m,precipitation,rain,weather_code,wind_speed_10m"
            "&hourly=temperature_2m,precipitation,rain,weather_code,wind_speed_10m"
            f"{date_query}&timezone=auto"
        )
        try:
            transport = httpx.AsyncHTTPTransport(local_address="0.0.0.0")
            client = httpx.AsyncClient(transport=transport, timeout=5.0)
        except Exception:
            client = httpx.AsyncClient(timeout=5.0)

        async with client:
            try:
                res = await client.get(url)
                res.raise_for_status()
                data = res.json()
                curr = data.get("current", {}) or {}
                hourly = data.get("hourly", {}) or {}

                slot = _extract_hourly_slot(
                    hourly,
                    target_hour=target_hour,
                    current_time_iso=curr.get("time"),
                    target_date_iso=target_date_iso,
                )

                if slot is not None:
                    idx, ts_label = slot
                    temp = _safe_list_float(hourly.get("temperature_2m"), idx, 28.0)
                    precip_val = _safe_list_float(hourly.get("precipitation"), idx, 0.0)
                    rain_val = _safe_list_float(hourly.get("rain"), idx, 0.0)
                    rain_mm = round(max(0.0, precip_val, rain_val), 2)
                    wind_speed = round(
                        max(0.0, _safe_list_float(hourly.get("wind_speed_10m"), idx, 12.0)),
                        1,
                    )
                    weather_code = _safe_list_int(hourly.get("weather_code"), idx, 1)
                    condition = classify_weather_condition(weather_code, rain_mm)
                    resolved_date = (
                        ts_label.split("T", 1)[0]
                        if "T" in ts_label
                        else (target_date_iso or today.isoformat())
                    )
                    return {
                        "temp": round(temp, 1),
                        "precipitation": rain_mm,
                        "rain_mm": rain_mm,
                        "wind_speed": wind_speed,
                        "weather_code": weather_code,
                        "is_raining": rain_mm > 0.1 or weather_code in (51, 53, 55, 61, 63, 65, 80, 81, 82, 95, 96, 99),
                        "condition": condition,
                        "forecast_hour": hour_label,
                        "forecast_date": resolved_date,
                        "forecast_time": ts_label,
                        "source": "hourly_forecast",
                        "forecast_mode": "live_forecast",
                        "is_estimated": False,
                        "is_fallback": False,
                        "forecast_note": None,
                    }

                precip_curr = float(curr.get("precipitation", 0.0) or 0.0)
                rain_curr = float(curr.get("rain", 0.0) or 0.0)
                rain_mm = round(max(0.0, precip_curr, rain_curr), 2)
                wind_speed = round(max(0.0, float(curr.get("wind_speed_10m", 12.0) or 12.0)), 1)
                weather_code = int(curr.get("weather_code", 1) or 1)
                temp = round(float(curr.get("temperature_2m", 28.0) or 28.0), 1)
                condition = classify_weather_condition(weather_code, rain_mm)

                return {
                    "temp": temp,
                    "precipitation": rain_mm,
                    "rain_mm": rain_mm,
                    "wind_speed": wind_speed,
                    "weather_code": weather_code,
                    "is_raining": rain_mm > 0.1 or weather_code in (51, 53, 55, 61, 63, 65, 80, 81, 82, 95, 96, 99),
                    "condition": condition,
                    "forecast_hour": hour_label,
                    "forecast_date": target_date_iso or today.isoformat(),
                    "source": "live_current",
                    "forecast_mode": "live_forecast",
                    "is_estimated": False,
                    "is_fallback": False,
                    "forecast_note": None,
                }
            except Exception:
                return {
                    "temp": 28.0,
                    "precipitation": 0.0,
                    "rain_mm": 0.0,
                    "wind_speed": 12.0,
                    "weather_code": 2,
                    "is_raining": False,
                    "condition": "Berawan Sebagian (Fallback)",
                    "forecast_hour": hour_label,
                    "forecast_date": target_date_iso or today.isoformat(),
                    "source": "fallback",
                    "forecast_mode": "fallback",
                    "is_estimated": True,
                    "is_fallback": True,
                    "forecast_note": "Prakiraan cuaca sementara offline; memakai estimasi standar.",
                }
