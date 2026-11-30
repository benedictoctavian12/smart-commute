from typing import Any, Dict, List, Optional

from app.core.logging_config import get_logger
from app.services.routing_services.geometry_utils import (
    create_async_client,
    haversine_km,
    is_airport_internal_terminal,
    is_valid_station_name,
    normalize_station_name,
)

logger = get_logger(__name__)
PHOTON_REVERSE_URL = "https://photon.komoot.io/reverse"
NOMINATIM_SEARCH_URL = "https://nominatim.openstreetmap.org/search"
PHOTON_RAIL_TAGS = (
    "&osm_tag=railway:station&osm_tag=railway:halt"
    "&osm_tag=station:subway&osm_tag=station:light_rail"
)


def _add_candidate(
    cands: List[Dict[str, Any]],
    raw: Optional[str],
    s_lat: float,
    s_lng: float,
    lat: float,
    lng: float,
    t_lat: Optional[float],
    t_lng: Optional[float],
    city: str = "",
) -> None:
    if not is_valid_station_name(raw):
        return
    nkey = normalize_station_name(raw)
    d_orig = haversine_km(lat, lng, s_lat, s_lng)
    if any(c["norm_key"] == nkey or haversine_km(s_lat, s_lng, c["lat"], c["lng"]) < 0.25 for c in cands):
        return
    d_tgt = haversine_km(s_lat, s_lng, t_lat, t_lng) if (t_lat is not None and t_lng is not None) else 0.0
    penalty = 8.0 if (is_airport_internal_terminal(raw) and d_orig > 1.5) else 0.0
    cands.append({
        "name": raw.strip(),
        "norm_key": nkey,
        "lat": s_lat,
        "lng": s_lng,
        "dist_km": round(d_orig, 2),
        "score": d_orig + 0.28 * d_tgt + penalty,
        "city": city,
    })


async def find_candidate_stations_global(
    lat: float,
    lng: float,
    target_lat: Optional[float] = None,
    target_lng: Optional[float] = None,
    radius_km: int = 18,
) -> List[Dict[str, Any]]:
    """Search global rail/metro stations via Photon with Nominatim fallback."""
    cands: List[Dict[str, Any]] = []
    for rad in (radius_km, 35):
        async with create_async_client(timeout=6.0) as client:
            try:
                resp = await client.get(f"{PHOTON_REVERSE_URL}?lat={lat}&lon={lng}&radius={rad}&limit=30{PHOTON_RAIL_TAGS}")
                if resp.status_code == 200:
                    for feat in resp.json().get("features", []):
                        coords, props = feat.get("geometry", {}).get("coordinates", []), feat.get("properties", {})
                        if len(coords) >= 2:
                            city = props.get("city") or props.get("state") or props.get("country") or ""
                            _add_candidate(cands, props.get("name") or props.get("localname"), float(coords[1]), float(coords[0]), lat, lng, target_lat, target_lng, city)
                if cands:
                    break
            except Exception as exc:
                logger.warning("Photon station lookup error: %s", exc)

    if not cands:
        deg = radius_km / 111.0
        vb = f"{lng - deg},{lat + deg},{lng + deg},{lat - deg}"
        async with create_async_client(timeout=6.0) as client:
            try:
                resp = await client.get(f"{NOMINATIM_SEARCH_URL}?format=jsonv2&q=[railway=station]&viewbox={vb}&bounded=1&limit=20")
                if resp.status_code == 200:
                    for item in resp.json():
                        raw = item.get("name") or item.get("display_name", "").split(",")[0]
                        _add_candidate(cands, raw, float(item["lat"]), float(item["lon"]), lat, lng, target_lat, target_lng)
            except Exception as exc:
                logger.warning("Nominatim station lookup error: %s", exc)

    cands.sort(key=lambda x: x["score"])
    return cands


async def find_nearest_station_global(lat: float, lng: float, radius_m: int = 15000) -> Optional[Dict[str, Any]]:
    """Return single nearest rail/metro station for backward compatibility."""
    cands = await find_candidate_stations_global(lat, lng, radius_km=max(8, radius_m // 1000))
    return cands[0] if cands else None
