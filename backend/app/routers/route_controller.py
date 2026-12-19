from fastapi import APIRouter, HTTPException

from app.ml.air_quality.aq_store import log_aq_observation
from app.ml.delay_risk.delay_store import log_delay_observation
from app.schemas.route_schema import AnalyzeCommuteRequest, RoutePreviewRequest
from app.services.analytics_service import AnalyticsService
from app.services.markov_hmm import parse_hhmm, parse_time_and_day
from app.services.routing_services import get_route_possibilities
from app.services.weather_service import WeatherService

router = APIRouter(prefix="/api", tags=["Commute Routing & DSS"])


def _resolve_available_window(departure_time: str, target_arrival_time: str | None, base_min: float) -> float:
    dep_h, dep_m = parse_hhmm(departure_time, default_hour=7, default_minute=30)
    if target_arrival_time and str(target_arrival_time).strip():
        tar_h, tar_m = parse_hhmm(target_arrival_time, default_hour=9, default_minute=0)
        return float((tar_h * 60 + tar_m) - (dep_h * 60 + dep_m))
    return max(45.0, round(float(base_min) * 1.45 + 15.0))


@router.post("/preview")
async def preview_routes(req: RoutePreviewRequest):
    try:
        routes = await get_route_possibilities(req.originCoords, req.destCoords, req.mode)
        return {"routes": routes}
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@router.post("/analyze")
async def analyze_commute(req: AnalyzeCommuteRequest):
    try:
        active_route = req.selectedRoute or {}
        raw_dist = active_route.get("distance_km")
        dist_km = max(0.1, float(raw_dist if raw_dist is not None and float(raw_dist) > 0 else 15.0))
        raw_base = (
            active_route.get("free_flow_minutes")
            or active_route.get("duration_minutes")
            or active_route.get("duration_min")
        )
        base_min = max(1.0, float(raw_base if raw_base is not None and float(raw_base) > 0 else 35.0))
        planned_date = req.resolved_planned_date()

        weather = await WeatherService.get_live_weather(
            req.originCoords[0],
            req.originCoords[1],
            departure_time=req.departureTime,
            planned_date=planned_date,
        )
        origin_name = active_route.get("origin_name") or f"{req.originCoords[0]:.4f}, {req.originCoords[1]:.4f}"
        dest_name = active_route.get("dest_name") or f"{req.destCoords[0]:.4f}, {req.destCoords[1]:.4f}"

        summary, options = AnalyticsService.evaluate_options(
            dist_km=dist_km, base_min=base_min, weather=weather,
            selected_mode=req.selectedMode, driver_skill=req.driverSkill,
            departure_time=req.departureTime, day_type=req.dayType,
            target_arrival_time=req.targetArrivalTime,
            origin_display=origin_name, dest_display=dest_name,
            planned_date=planned_date,
        )

        hours, _, _, is_weekend, is_rush_flag = parse_time_and_day(req.departureTime, req.dayType)
        avail_win = _resolve_available_window(req.departureTime, req.targetArrivalTime, base_min)
        telemetry = summary.ml_telemetry or {}
        cong_mult = float(telemetry.get("congestion_multiplier") if telemetry.get("congestion_multiplier") is not None else 1.2)
        ambient_pm25 = float(telemetry.get("ambient_pm25_ugm3") if telemetry.get("ambient_pm25_ugm3") is not None else 45.0)
        w = weather or {}
        precip = max(0.0, float(w.get("precipitation") if w.get("precipitation") is not None else 0.0))
        temp_c = float(w.get("temp") if w.get("temp") is not None else 28.0)
        wind_kmh = max(0.0, float(w.get("wind_speed") if w.get("wind_speed") is not None else 12.0))

        log_aq_observation(
            hour_of_day=hours, is_weekend=is_weekend,
            temperature_c=temp_c,
            precipitation_mm=precip,
            wind_speed_kmh=wind_kmh,
            congestion_multiplier=cong_mult,
            predicted_pm25=ambient_pm25, is_rush_hour=is_rush_flag,
        )

        is_rush = 1 if cong_mult >= 1.38 else 0
        for opt in options:
            buf_min = (avail_win - opt.duration_min) if avail_win > 0 else -20.0
            log_delay_observation(
                buffer_minutes=buf_min, distance_km=dist_km, precipitation_mm=precip,
                route_type=opt.key, congestion_multiplier=cong_mult,
                is_rush_hour=is_rush, driver_skill=req.driverSkill, p_late=opt.p_late,
            )

        return {"summary": summary, "options": options}
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))
