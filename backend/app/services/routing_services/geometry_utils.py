import math
import re
from typing import Any, Dict, List, Optional
import httpx

HEADERS = {
    "User-Agent": "SmartCommuteDSS/2.0 (Global Multimodal Transit Engine)",
    "Accept": "application/json",
}


def create_async_client(timeout: float = 8.0) -> httpx.AsyncClient:
    """Create async HTTP client preferring IPv4 to avoid local IPv6 routing hangs."""
    try:
        transport = httpx.AsyncHTTPTransport(local_address="0.0.0.0")
        return httpx.AsyncClient(transport=transport, timeout=timeout, headers=HEADERS)
    except Exception:
        return httpx.AsyncClient(timeout=timeout, headers=HEADERS)


def haversine_km(lat1: float, lng1: float, lat2: float, lng2: float) -> float:
    """Compute great-circle distance (Haversine) in kilometers."""
    r = 6371.0
    phi1, phi2 = math.radians(lat1), math.radians(lat2)
    dphi, dlambda = math.radians(lat2 - lat1), math.radians(lng2 - lng1)
    a = math.sin(dphi / 2.0) ** 2 + math.cos(phi1) * math.cos(phi2) * math.sin(dlambda / 2.0) ** 2
    a = min(1.0, max(0.0, a))
    return 2.0 * r * math.atan2(math.sqrt(a), math.sqrt(1.0 - a))


def normalize_station_name(name: str) -> str:
    """Normalize station names to deduplicate platforms and exits."""
    cleaned = re.sub(r"\s*\((exit|pintu|gate|line|platform|peron|ccl|nel|ewl|nsl|dtl|tel)[^)]*\)", "", name, flags=re.IGNORECASE)
    cleaned = re.sub(r"^(stasiun|station|gare|bahnhof|estación|stazione)\s+", "", cleaned, flags=re.IGNORECASE)
    return cleaned.strip().lower()


def is_valid_station_name(name: Optional[str]) -> bool:
    """Filter out short gate/exit labels that are not primary station names."""
    if not name or len(name.strip()) <= 2:
        return False
    return not bool(re.match(r"^(exit|pintu|gate|entrance|uscita|sortie|ausgang)\s*\d*[a-z]?$", name.strip(), flags=re.IGNORECASE))


def is_airport_internal_terminal(name: str) -> bool:
    """Detect internal airport terminal people-mover stops (e.g., Terminal 1/2/3)."""
    return bool(re.match(r"^terminal\s*\d+[a-z]?$", name.strip(), flags=re.IGNORECASE))


def ensure_endpoints(coords: List[List[float]], start_pt: List[float], end_pt: List[float]) -> List[List[float]]:
    """Snap or attach start and end points so segment polylines remain continuous."""
    if not coords:
        return [start_pt, end_pt]
    cleaned = list(coords)
    if haversine_km(cleaned[0][0], cleaned[0][1], start_pt[0], start_pt[1]) > 0.015:
        cleaned.insert(0, start_pt)
    else:
        cleaned[0] = start_pt
    if haversine_km(cleaned[-1][0], cleaned[-1][1], end_pt[0], end_pt[1]) > 0.015:
        cleaned.append(end_pt)
    else:
        cleaned[-1] = end_pt
    return cleaned


def extract_intermediate_stations(
    rail_coords: List[List[float]], station_pool: List[Dict[str, Any]],
    st_origin: Dict[str, Any], st_dest: Dict[str, Any], corridor_threshold_km: float = 0.38,
) -> List[Dict[str, Any]]:
    """Detect ordered intermediate stations located along the rail corridor."""
    origin_node = {"name": st_origin["name"], "lat": st_origin["lat"], "lng": st_origin["lng"], "role": "origin"}
    dest_node = {"name": st_dest["name"], "lat": st_dest["lat"], "lng": st_dest["lng"], "role": "destination"}
    if len(rail_coords) < 2:
        return [origin_node, dest_node]

    step = max(1, len(rail_coords) // 250)
    sampled = [(i, rail_coords[i]) for i in range(0, len(rail_coords), step)]
    if sampled[-1][0] != len(rail_coords) - 1:
        sampled.append((len(rail_coords) - 1, rail_coords[-1]))

    matched, seen = [], {st_origin["norm_key"], st_dest["norm_key"]}
    for st in station_pool:
        nkey = st.get("norm_key") or normalize_station_name(st["name"])
        if nkey in seen or is_airport_internal_terminal(st["name"]):
            continue
        best_idx, best_dist = min(((idx, haversine_km(st["lat"], st["lng"], pt[0], pt[1])) for idx, pt in sampled), key=lambda x: x[1])
        if best_dist <= corridor_threshold_km:
            seen.add(nkey)
            matched.append((best_idx, {"name": st["name"], "lat": st["lat"], "lng": st["lng"], "role": "intermediate"}))

    matched.sort(key=lambda x: x[0])
    return [origin_node, *(item[1] for item in matched), dest_node]


_create_async_client = create_async_client
_ensure_endpoints = ensure_endpoints
_normalize_station_name = normalize_station_name
_is_valid_station_name = is_valid_station_name
_is_airport_internal_terminal = is_airport_internal_terminal
