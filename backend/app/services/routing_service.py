"""Backward-compatible thin facade re-exporting from app.services.routing_services."""

from app.services.routing_services import (
    apply_ml_eta_to_routes as _apply_ml_eta_to_routes,
    build_global_transit_routes,
    create_async_client as _create_async_client,
    ensure_endpoints as _ensure_endpoints,
    extract_intermediate_stations,
    fetch_access_leg_route,
    fetch_brouter,
    fetch_osrm,
    find_candidate_stations_global,
    find_nearest_station_global,
    get_route_possibilities,
    haversine_km,
    resolve_time_context as _resolve_time_context,
)

__all__ = [
    "build_global_transit_routes",
    "extract_intermediate_stations",
    "fetch_access_leg_route",
    "fetch_brouter",
    "fetch_osrm",
    "find_candidate_stations_global",
    "find_nearest_station_global",
    "get_route_possibilities",
    "haversine_km",
]
