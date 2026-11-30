from typing import Any, Dict, Optional

from app.ml.congestion.dataset_store import log_route_observation
from app.services.dss_scorer import score_and_build_summary
from app.services.markov_hmm import (
    compute_markov_hmm_state,
    get_traffic_multiplier,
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
        target_arrival_time: str, origin_display: str, dest_display: str,
    ):
        hours, _, dow, is_weekend, is_rush_flag = parse_time_and_day(departure_time, day_type)
        temp_c = float(weather.get("temp", 28.0))
        precip_mm = float(weather.get("precipitation", 0.0))
        wind_kmh = float(weather.get("wind_speed", 12.0))
        w_code = int(weather.get("weather_code", 1))
        ff_sec = max(60.0, float(base_min) * 60.0)

        traffic_mult, traffic_desc = get_traffic_multiplier(
            departure_time, day_type, dist_km=dist_km, base_min=base_min,
            weather=weather, route_type=selected_mode,
        )
        is_rush = traffic_mult >= 1.38
        hmm_state = compute_markov_hmm_state(traffic_mult, weather, is_rush)

        log_route_observation(
            hour_of_day=hours, day_of_week=dow, distance_km=dist_km,
            free_flow_duration_sec=ff_sec, route_type=selected_mode,
            temperature_c=temp_c, precipitation_mm=precip_mm,
            wind_speed_kmh=wind_kmh, weather_code=w_code, source="analyze_telemetry",
        )

        dep_h, dep_m = map(int, departure_time.split(":"))
        tar_h, tar_m = map(int, target_arrival_time.split(":"))
        available_window = (tar_h * 60 + tar_m) - (dep_h * 60 + dep_m)

        raw_options, car_dur, ambient_pm25 = calculate_transport_modes(
            dist_km=dist_km, ff_sec=ff_sec, hours=hours, dow=dow,
            is_weekend=is_weekend, is_rush_flag=is_rush_flag, is_rush_corridor=is_rush,
            temp_c=temp_c, precip_mm=precip_mm, wind_kmh=wind_kmh,
            traffic_mult=traffic_mult, hmm_risk=hmm_state["hidden_state_risk"],
            selected_mode=selected_mode, driver_skill=driver_skill,
            available_window=available_window,
        )

        return score_and_build_summary(
            raw_options=raw_options, car_dur=car_dur, ambient_pm25=ambient_pm25,
            dist_km=dist_km, base_min=base_min, weather=weather,
            selected_mode=selected_mode, departure_time=departure_time,
            day_type=day_type, origin_display=origin_display, dest_display=dest_display,
            traffic_mult=traffic_mult, traffic_desc=traffic_desc,
            is_rush=is_rush, hmm_state=hmm_state,
        )
