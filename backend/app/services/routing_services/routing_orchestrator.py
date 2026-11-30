from typing import Any, Dict, List, Optional

from app.services.routing_services.krl_routing import build_global_transit_routes
from app.services.routing_services.osrm_routing import (
    build_car_routes,
    build_motorcycle_routes,
)
from app.services.routing_services.route_enricher import (
    apply_ml_eta_to_routes,
    resolve_time_context,
)
from app.services.weather_service import WeatherService


async def get_route_possibilities(
    origin_coords: List[float],
    dest_coords: List[float],
    mode: str = "car",
    departure_time: Optional[str] = None,
    day_type: str = "weekday",
    weather: Optional[Dict[str, Any]] = None,
) -> List[Dict[str, Any]]:
    """Coordinate mode-specific routing providers and enrich ETAs with ML congestion predictions."""
    orig_lat, orig_lng = origin_coords[0], origin_coords[1]
    dest_lat, dest_lng = dest_coords[0], dest_coords[1]
    live_weather = weather if weather is not None else await WeatherService.get_live_weather(orig_lat, orig_lng)
    hour_of_day, day_of_week, is_weekend = resolve_time_context(departure_time, day_type)

    if mode == "krl":
        routes = await build_global_transit_routes(orig_lat, orig_lng, dest_lat, dest_lng)
    elif mode == "car":
        routes = await build_car_routes(orig_lat, orig_lng, dest_lat, dest_lng)
    else:
        routes = await build_motorcycle_routes(orig_lat, orig_lng, dest_lat, dest_lng)

    return apply_ml_eta_to_routes(routes, mode, live_weather, hour_of_day, day_of_week, is_weekend)
