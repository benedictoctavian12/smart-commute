from datetime import datetime
from typing import Any, Dict, List, Optional, Tuple

from app.ml.data_pipeline import log_route_observation
from app.ml.predictor import predict_congestion_multiplier


def resolve_time_context(departure_time: Optional[str], day_type: str) -> Tuple[int, int, int]:
    """Resolve (hour_of_day, day_of_week, is_weekend) from departure time or current clock."""
    now = datetime.now()
    hour = now.hour
    if departure_time and ":" in departure_time:
        try:
            hour = max(0, min(23, int(departure_time.split(":")[0])))
        except Exception:
            hour = now.hour

    if day_type in ("weekend", "holiday"):
        dow = 6 if day_type == "holiday" else 5
        return hour, dow, 1

    dow = now.weekday() if now.weekday() < 5 else 1
    return hour, dow, 0


def apply_ml_eta_to_routes(
    routes: List[Dict[str, Any]],
    mode: str,
    weather: Dict[str, Any],
    hour_of_day: int,
    day_of_week: int,
    is_weekend: int,
) -> List[Dict[str, Any]]:
    """Adjust route ETAs using ML congestion multiplier and log primary route telemetry."""
    if not routes:
        return routes

    w = weather or {}
    temp_c = float(w.get("temp") if w.get("temp") is not None else 28.0)
    precip_mm = max(0.0, float(w.get("precipitation") if w.get("precipitation") is not None else 0.0))
    wind_kmh = max(0.0, float(w.get("wind_speed") if w.get("wind_speed") is not None else 12.0))
    w_code = int(w.get("weather_code") if w.get("weather_code") is not None else 1)

    for idx, route in enumerate(routes):
        dist_km = max(0.2, float(route.get("distance_km") or 1.0))
        free_flow_min = max(1.0, float(route.get("duration_minutes") or 5.0))
        free_flow_sec = free_flow_min * 60.0

        rt = 3 if mode == "krl" else (2 if mode == "motorcycle" else (0 if idx == 0 else 1))
        ml_mult = predict_congestion_multiplier(
            hour_of_day=hour_of_day,
            day_of_week=day_of_week,
            distance_km=dist_km,
            free_flow_duration_sec=free_flow_sec,
            route_type=rt,
            temperature_c=temp_c,
            precipitation_mm=precip_mm,
            wind_speed_kmh=wind_kmh,
            is_weekend=is_weekend,
        )

        if mode == "krl" and isinstance(route.get("segments"), dict):
            seg = route["segments"]
            d_access = float(seg.get("first_mile_km", 0.0)) + float(seg.get("last_mile_km", 0.0))
            d_rail = float(seg.get("rail_km", 0.0))
            access_ratio = min(0.65, max(0.15, d_access / max(0.1, d_access + d_rail)))
            rail_mult = 1.0 + 0.08 * (ml_mult - 1.0)
            eff_mult = access_ratio * ml_mult + (1.0 - access_ratio) * rail_mult
            adjusted_min = max(3, round(free_flow_min * eff_mult))
        else:
            adjusted_min = max(2, round(free_flow_min * ml_mult))

        route["free_flow_minutes"] = round(free_flow_min, 1)
        route["duration_minutes"] = adjusted_min
        route["ml_congestion_multiplier"] = round(ml_mult, 3)
        route["ml_powered"] = True

        if idx == 0:
            log_route_observation(
                hour_of_day=hour_of_day, day_of_week=day_of_week, distance_km=dist_km,
                free_flow_duration_sec=free_flow_sec, route_type=rt, temperature_c=temp_c,
                precipitation_mm=precip_mm, wind_speed_kmh=wind_kmh, weather_code=w_code,
                source="route_preview_telemetry",
            )

    return routes


_resolve_time_context = resolve_time_context
_apply_ml_eta_to_routes = apply_ml_eta_to_routes
