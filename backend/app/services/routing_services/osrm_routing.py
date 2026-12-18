import asyncio
from typing import Any, Dict, List

from app.core.logging_config import get_logger
from app.services.routing_services.brouter_routing import fetch_brouter
from app.services.routing_services.geometry_utils import create_async_client

logger = get_logger(__name__)
OSRM_CAR_URL = "https://router.project-osrm.org/route/v1/driving"
OSM_DE_FOOT_URL = "https://routing.openstreetmap.de/routed-foot/route/v1/foot"
OSM_DE_BIKE_URL = "https://routing.openstreetmap.de/routed-bike/route/v1/bike"


async def fetch_osrm(coords_str: str, profile: str = "driving", alternatives: bool = False) -> Dict[str, Any]:
    """Fetch road or pedestrian routes from OSRM / OSM.de endpoints."""
    alt_param = "true" if alternatives else "false"
    base_url = OSM_DE_FOOT_URL if profile == "foot" else OSRM_CAR_URL
    url = f"{base_url}/{coords_str}?overview=full&geometries=geojson&alternatives={alt_param}"
    async with create_async_client(timeout=7.0) as client:
        try:
            resp = await client.get(url)
            if resp.status_code == 200:
                return resp.json()
        except Exception as exc:
            logger.warning("OSRM request error (%s): %s", profile, exc)
    return {}


def _format_osrm_route(r: Dict[str, Any], idx: int, label: str, color: str, mode_type: str, dur_scale: float = 1.0, min_dur: int = 0) -> Dict[str, Any]:
    raw_dur = float(r.get("duration") or 0.0)
    raw_dist = float(r.get("distance") or 0.0)
    raw_coords = (r.get("geometry") or {}).get("coordinates") or []
    dur = max(1, round((raw_dur / 60.0) * dur_scale))
    return {
        "id": idx,
        "label": label,
        "distance_km": round(max(0.0, raw_dist / 1000.0), 2),
        "duration_minutes": max(min_dur, dur) if min_dur else dur,
        "color": color,
        "coordinates": [[pt[1], pt[0]] for pt in raw_coords if isinstance(pt, (list, tuple)) and len(pt) >= 2],
        "mode_type": mode_type,
    }


async def build_car_routes(orig_lat: float, orig_lng: float, dest_lat: float, dest_lng: float) -> List[Dict[str, Any]]:
    """Build primary and alternative driving routes for private cars via OSRM."""
    data = await fetch_osrm(f"{orig_lng},{orig_lat};{dest_lng},{dest_lat}", profile="driving", alternatives=True)
    if not data.get("routes"):
        return []
    labels = ["Mobil: Rute Utama (Tol / Arteri Cepat)", "Mobil: Rute Alternatif Non-Tol"]
    colors = ["#38bdf8", "#818cf8"]
    return [
        _format_osrm_route(r, idx, labels[idx] if idx < len(labels) else f"Mobil Opsi {idx + 1}", colors[idx % len(colors)], "car")
        for idx, r in enumerate(data["routes"][:2])
    ]


async def build_motorcycle_routes(orig_lat: float, orig_lng: float, dest_lat: float, dest_lng: float) -> List[Dict[str, Any]]:
    """Build arterial, non-toll shortcut (BRouter), and bypass routes for motorcycles."""
    results: List[Dict[str, Any]] = []
    colors = ["#f59e0b", "#d97706", "#b45309"]
    c_str = f"{orig_lng},{orig_lat};{dest_lng},{dest_lat}"
    mid_lat, mid_lng = (orig_lat + dest_lat) * 0.5 + 0.008, (orig_lng + dest_lng) * 0.5 - 0.008
    c_str3 = f"{orig_lng},{orig_lat};{mid_lng},{mid_lat};{dest_lng},{dest_lat}"

    d1, br_short, d3 = await asyncio.gather(
        fetch_osrm(c_str, profile="driving", alternatives=False),
        fetch_brouter(orig_lat, orig_lng, dest_lat, dest_lng, profile="shortest", timeout=6.0),
        fetch_osrm(c_str3, profile="driving", alternatives=False),
        return_exceptions=True,
    )
    if isinstance(d1, dict) and d1.get("routes"):
        results.append(_format_osrm_route(d1["routes"][0], 0, "Motor: Koridor Arteri Reguler", colors[0], "motorcycle", 0.8, 5))
    if isinstance(br_short, dict) and br_short.get("coordinates"):
        dist_km = round(max(0.0, float(br_short.get("distance_km") or 0.0)), 2)
        results.append({
            "id": len(results), "label": "Motor: Jalur Non-Tol / Jalan Pintas",
            "distance_km": dist_km, "duration_minutes": max(5, round((dist_km / 32.0) * 60.0)),
            "color": colors[1], "coordinates": br_short["coordinates"], "mode_type": "motorcycle",
        })
    if isinstance(d3, dict) and d3.get("routes"):
        results.append(_format_osrm_route(d3["routes"][0], len(results), "Motor: Bypass Koridor Alternatif", colors[2], "motorcycle", 0.78, 5))
    return results


async def build_fallback_transit_drive_route(orig_lat: float, orig_lng: float, dest_lat: float, dest_lng: float) -> List[Dict[str, Any]]:
    """Fallback direct road route when no rail station exists within 35 km."""
    d_car = await fetch_osrm(f"{orig_lng},{orig_lat};{dest_lng},{dest_lat}", profile="driving", alternatives=False)
    if not d_car.get("routes"):
        return []
    return [_format_osrm_route(d_car["routes"][0], 0, "Transit: Jalur Darat Langsung (Stasiun Tidak Tersedia di Area Ini)", "#ef4444", "krl")]
