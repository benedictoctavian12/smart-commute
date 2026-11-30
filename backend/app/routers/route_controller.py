from fastapi import APIRouter, HTTPException

from app.ml.delay_risk.delay_store import log_delay_observation
from app.schemas.route_schema import AnalyzeCommuteRequest, RoutePreviewRequest
from app.services.analytics_service import AnalyticsService
from app.services.routing_service import get_route_possibilities
from app.services.weather_service import WeatherService

router = APIRouter(prefix="/api", tags=["Commute Routing & DSS"])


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
        dist_km = float(active_route.get("distance_km") or 15.0)
        base_min = float(active_route.get("duration_min") or 35.0)

        weather = await WeatherService.get_live_weather(req.originCoords[0], req.originCoords[1])
        origin_name = active_route.get("origin_name") or f"{req.originCoords[0]:.4f}, {req.originCoords[1]:.4f}"
        dest_name = active_route.get("dest_name") or f"{req.destCoords[0]:.4f}, {req.destCoords[1]:.4f}"

        summary, options = AnalyticsService.evaluate_options(
            dist_km=dist_km,
            base_min=base_min,
            weather=weather,
            selected_mode=req.selectedMode,
            driver_skill=req.driverSkill,
            departure_time=req.departureTime,
            day_type=req.dayType,
            target_arrival_time=req.targetArrivalTime,
            origin_display=origin_name,
            dest_display=dest_name,
        )

        dep_h, dep_m = map(int, req.departureTime.split(":"))
        tar_h, tar_m = map(int, req.targetArrivalTime.split(":"))
        avail_win = (tar_h * 60 + tar_m) - (dep_h * 60 + dep_m)
        cong_mult = float((summary.ml_telemetry or {}).get("congestion_multiplier", 1.2))
        is_rush = 1 if cong_mult >= 1.38 else 0
        precip = float(weather.get("precipitation", 0.0))

        for opt in options:
            buf_min = (avail_win - opt.duration_min) if avail_win > 0 else -20.0
            log_delay_observation(
                buffer_minutes=buf_min,
                distance_km=dist_km,
                precipitation_mm=precip,
                route_type=opt.key,
                congestion_multiplier=cong_mult,
                is_rush_hour=is_rush,
                driver_skill=req.driverSkill,
                p_late=opt.p_late,
            )

        return {"summary": summary, "options": options}
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))
