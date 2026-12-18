import asyncio
from typing import Any, Dict, List, Optional, Tuple

from app.core.logging_config import get_logger
from app.services.routing_services.geometry_utils import create_async_client, haversine_km

logger = get_logger(__name__)
BROUTER_URL = "https://brouter.de/brouter"


async def fetch_brouter(
    start_lat: float,
    start_lng: float,
    end_lat: float,
    end_lng: float,
    profile: str = "rail",
    alt_idx: int = 0,
    timeout: float = 7.0,
) -> Optional[Dict[str, Any]]:
    """Query BRouter Global Engine for rail or shortest/trekking fallback routes."""
    lonlats = f"{start_lng:.6f},{start_lat:.6f}|{end_lng:.6f},{end_lat:.6f}"
    url = f"{BROUTER_URL}?lonlats={lonlats}&profile={profile}&alternativeidx={alt_idx}&format=geojson"
    async with create_async_client(timeout=timeout) as client:
        try:
            resp = await client.get(url)
            if resp.status_code == 200:
                features = resp.json().get("features", [])
                if features:
                    feat = features[0]
                    raw_coords = feat.get("geometry", {}).get("coordinates", [])
                    props = feat.get("properties", {})
                    if len(raw_coords) >= 2:
                        return {
                            "coordinates": [[pt[1], pt[0]] for pt in raw_coords],
                            "distance_km": float(props.get("track-length") or 0.0) / 1000.0,
                            "duration_min": float(props.get("total-time") or 0.0) / 60.0,
                        }
        except Exception as exc:
            logger.warning("BRouter request error (%s): %s", profile, exc)
    return None


async def resolve_rail_corridor(
    top_pairs: List[Tuple[Dict[str, Any], Dict[str, Any]]],
) -> List[Tuple[Dict[str, Any], Dict[str, Any], Dict[str, Any]]]:
    """Probe real rail connections via BRouter with trekking and straight-line fallbacks."""
    if not top_pairs:
        return []
    rail_tasks = [
        fetch_brouter(so["lat"], so["lng"], sd["lat"], sd["lng"], profile="rail", timeout=8.0)
        for so, sd in top_pairs
    ]
    rail_results = await asyncio.gather(*rail_tasks, return_exceptions=True)

    valid_plans: List[Tuple[Dict[str, Any], Dict[str, Any], Dict[str, Any]]] = []
    used_origin_keys = set()

    for (so, sd), rail_res in zip(top_pairs, rail_results):
        if isinstance(rail_res, dict) and rail_res.get("coordinates"):
            straight_km = max(0.5, haversine_km(so["lat"], so["lng"], sd["lat"], sd["lng"]))
            if rail_res["distance_km"] <= straight_km * 4.5:
                if not valid_plans or so["norm_key"] not in used_origin_keys:
                    valid_plans.append((so, sd, rail_res))
                    used_origin_keys.add(so["norm_key"])
                if len(valid_plans) >= 2:
                    break

    if not valid_plans:
        so, sd = top_pairs[0]
        first_res = rail_results[0] if (rail_results and isinstance(rail_results[0], dict)) else None
        if not first_res:
            first_res = await fetch_brouter(so["lat"], so["lng"], sd["lat"], sd["lng"], profile="trekking", timeout=6.0)
        if not first_res:
            d_km = haversine_km(so["lat"], so["lng"], sd["lat"], sd["lng"])
            first_res = {
                "coordinates": [[so["lat"], so["lng"]], [sd["lat"], sd["lng"]]],
                "distance_km": d_km,
                "duration_min": (d_km / 45.0) * 60.0,
            }
        valid_plans.append((so, sd, first_res))

    return valid_plans
