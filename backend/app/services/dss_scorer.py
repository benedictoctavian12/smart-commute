from typing import Any, Dict, List, Optional, Tuple

from app.schemas.route_schema import (
    OptimalTimeRecommendation,
    RouteSummary,
    TransportOption,
)
from app.services.markov_hmm import get_traffic_multiplier, parse_hhmm


def score_and_build_summary(
    raw_options: List[TransportOption],
    car_dur: float,
    ambient_pm25: float,
    dist_km: float,
    base_min: float,
    weather: Dict[str, Any],
    selected_mode: str,
    departure_time: str,
    day_type: str,
    origin_display: str,
    dest_display: str,
    traffic_mult: float,
    traffic_desc: str,
    is_rush: bool,
    hmm_state: Dict[str, Any],
    planned_date: Optional[str] = None,
) -> Tuple[RouteSummary, List[TransportOption]]:
    """Rank transport options using hybrid AI DSS utility score and build RouteSummary."""
    if raw_options:
        best_opt = min(
            raw_options,
            key=lambda x: (x.p_late * 0.65 + (x.co2_grams / 1000.0) * 0.35),
        )
        for opt in raw_options:
            opt.recommended = opt.key == best_opt.key

    dep_h, dep_m = parse_hhmm(departure_time, default_hour=7, default_minute=30)
    normalized_dep = f"{dep_h:02d}:{dep_m:02d}"
    earlier_time = f"{max(5, dep_h - 1):02d}:{dep_m:02d}"
    earlier_mult, _ = get_traffic_multiplier(
        earlier_time,
        day_type,
        dist_km=dist_km,
        base_min=base_min,
        weather=weather,
        route_type=selected_mode,
    )
    saved_mins = (
        int(car_dur * (traffic_mult - earlier_mult) / max(1.0, traffic_mult))
        if traffic_mult > 1.25
        else 0
    )

    opt_rec = OptimalTimeRecommendation(
        recommended_departure=earlier_time if saved_mins > 10 else normalized_dep,
        saved_minutes=max(0, saved_mins),
        advice=(
            f"Berangkat sebelum puncak jam kerja ({earlier_time}) menghemat ~{saved_mins} menit di jalan."
            if saved_mins > 10
            else "Waktu keberangkatan Anda sudah berada di luar jam macet parah."
        ),
    )

    enriched_telemetry = dict(hmm_state)
    enriched_telemetry["ambient_pm25_ugm3"] = round(float(ambient_pm25), 1)
    enriched_telemetry["active_models"] = [
        "commute_model.joblib",
        "air_quality_model.joblib",
        "delay_classifier.joblib",
    ]

    day_status = (
        "Hari Kerja (Weekday)"
        if day_type == "weekday"
        else ("Akhir Pekan" if day_type == "weekend" else "Hari Libur")
    )
    summary = RouteSummary(
        origin_resolved=origin_display,
        destination_resolved=dest_display,
        distance_km=round(dist_km, 2),
        base_duration_min=round(base_min, 1),
        weather_live=weather,
        planned_departure=f"{normalized_dep} WIB",
        planned_date=planned_date,
        day_status=day_status,
        traffic_status="Macet Padat" if is_rush else "Lancar / Normal",
        traffic_factor_desc=traffic_desc,
        optimal_window=opt_rec,
        ml_telemetry=enriched_telemetry,
    )
    return summary, raw_options
