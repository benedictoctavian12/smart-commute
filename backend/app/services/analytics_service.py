from typing import Any, Dict, Optional

from app.ml.congestion.dataset_store import log_route_observation
from app.services.dss_scorer import score_and_build_summary
from app.services.markov_hmm import (
    compute_markov_hmm_state,
    get_traffic_multiplier,
    parse_hhmm,
    parse_time_and_day,
)
from app.services.mode_calculator import calculate_transport_modes


class AnalyticsService:
    """Multi-Model Hybrid AI Analytics & Decision Support Service facade."""

    @staticmethod
    def _parse_time_and_day(time_str: str, day_type: str):
        return parse_time_and_day(time_str, day_type)

    @staticmethod
    def get_traffic_multiplier(
        time_str: str, day_type: str, dist_km: float = 15.0,
        base_min: float = 35.0, weather: Optional[dict] = None, route_type: Any = 0,
    ):
        return get_traffic_multiplier(time_str, day_type, dist_km, base_min, weather, route_type)

    @staticmethod
    def compute_markov_hmm_state(traffic_mult: float, weather: dict, is_rush: bool) -> Dict[str, Any]:
        return compute_markov_hmm_state(traffic_mult, weather, is_rush)

    @staticmethod
    def evaluate_options(
        dist_km: float, base_min: float, weather: dict, selected_mode: str,
        driver_skill: str, departure_time: str, day_type: str,
        target_arrival_time: Optional[str], origin_display: str, dest_display: str,
        planned_date: Optional[str] = None,
    ):
        w = weather or {}
        safe_dist = max(0.1, float(dist_km))
        safe_base_min = max(1.0, float(base_min))
        hours, _, dow, is_weekend, is_rush_flag = parse_time_and_day(departure_time, day_type)
        temp_c = float(w.get("temp") if w.get("temp") is not None else 28.0)
        precip_mm = max(0.0, float(w.get("precipitation") if w.get("precipitation") is not None else 0.0))
        wind_kmh = max(0.0, float(w.get("wind_speed") if w.get("wind_speed") is not None else 12.0))
        w_code = int(w.get("weather_code") if w.get("weather_code") is not None else 1)
        ff_sec = max(60.0, safe_base_min * 60.0)

        traffic_mult, traffic_desc = get_traffic_multiplier(
            departure_time, day_type, dist_km=safe_dist, base_min=safe_base_min,
            weather=w, route_type=selected_mode,
        )
        is_rush = traffic_mult >= 1.38
        hmm_state = compute_markov_hmm_state(traffic_mult, w, is_rush)

        log_route_observation(
            hour_of_day=hours, day_of_week=dow, distance_km=safe_dist,
            free_flow_duration_sec=ff_sec, route_type=selected_mode,
            temperature_c=temp_c, precipitation_mm=precip_mm,
            wind_speed_kmh=wind_kmh, weather_code=w_code, source="analyze_telemetry",
        )

        dep_h, dep_m = parse_hhmm(departure_time, default_hour=7, default_minute=30)
        if target_arrival_time and str(target_arrival_time).strip():
            tar_h, tar_m = parse_hhmm(target_arrival_time, default_hour=9, default_minute=0)
            available_window = (tar_h * 60 + tar_m) - (dep_h * 60 + dep_m)
        else:
            available_window = max(45.0, round(safe_base_min * 1.45 + 15.0))

        raw_options, car_dur, ambient_pm25 = calculate_transport_modes(
            dist_km=safe_dist, ff_sec=ff_sec, hours=hours, dow=dow,
            is_weekend=is_weekend, is_rush_flag=is_rush_flag, is_rush_corridor=is_rush,
            temp_c=temp_c, precip_mm=precip_mm, wind_kmh=wind_kmh,
            traffic_mult=traffic_mult, hmm_risk=hmm_state["hidden_state_risk"],
            selected_mode=selected_mode, driver_skill=driver_skill,
            available_window=available_window,
        )

        return score_and_build_summary(
            raw_options=raw_options, car_dur=car_dur, ambient_pm25=ambient_pm25,
            dist_km=safe_dist, base_min=safe_base_min, weather=w,
            selected_mode=selected_mode, departure_time=f"{dep_h:02d}:{dep_m:02d}",
            day_type=day_type, origin_display=origin_display, dest_display=dest_display,
            traffic_mult=traffic_mult, traffic_desc=traffic_desc,
            is_rush=is_rush, hmm_state=hmm_state,
            planned_date=planned_date or w.get("forecast_date"),
        )
