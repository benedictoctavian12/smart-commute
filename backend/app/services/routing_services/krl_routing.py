import asyncio
from typing import Any, Dict, List, Tuple

from app.services.routing_services.brouter_routing import fetch_brouter, resolve_rail_corridor
from app.services.routing_services.geometry_utils import (
    ensure_endpoints,
    extract_intermediate_stations,
    haversine_km,
)
from app.services.routing_services.krl_stations import (
    find_candidate_stations_global,
    find_nearest_station_global,
)
from app.services.routing_services.osrm_routing import build_fallback_transit_drive_route, fetch_osrm


async def fetch_access_leg_route(
    start_lat: float, start_lng: float, end_lat: float, end_lng: float,
) -> Tuple[List[List[float]], float, float]:
    """Compute first-mile/last-mile access leg using BRouter shortest & OSRM driving/foot."""
    c_str = f"{start_lng:.6f},{start_lat:.6f};{end_lng:.6f},{end_lat:.6f}"
    s_pt, e_pt = [start_lat, start_lng], [end_lat, end_lng]
    br_res, car_res = await asyncio.gather(
        fetch_brouter(start_lat, start_lng, end_lat, end_lng, profile="shortest", timeout=6.5),
        fetch_osrm(c_str, profile="driving", alternatives=False),
        return_exceptions=True,
    )
    opts: List[Tuple[float, List[List[float]]]] = []
    if isinstance(br_res, dict) and br_res.get("coordinates") and br_res.get("distance_km", 0) > 0:
        opts.append((br_res["distance_km"], br_res["coordinates"]))
    if isinstance(car_res, dict) and car_res.get("routes"):
        r = car_res["routes"][0]
        pts = [[pt[1], pt[0]] for pt in r.get("geometry", {}).get("coordinates", [])]
        d_km = float(r.get("distance", 0.0)) / 1000.0
        if pts and d_km > 0:
            opts.append((d_km, pts))
    if opts:
        opts.sort(key=lambda x: x[0])
        best_d, best_c = opts[0]
        spd = 4.8 if best_d <= 1.2 else 16.0
        return ensure_endpoints(best_c, s_pt, e_pt), round(best_d, 2), round(max(2.0, (best_d / spd) * 60.0), 1)
    foot_res = await fetch_osrm(c_str, profile="foot", alternatives=False)
    if isinstance(foot_res, dict) and foot_res.get("routes"):
        r = foot_res["routes"][0]
        pts = [[pt[1], pt[0]] for pt in r.get("geometry", {}).get("coordinates", [])]
        d_km = float(r.get("distance", 0.0)) / 1000.0
        if pts and d_km > 0:
            return ensure_endpoints(pts, s_pt, e_pt), round(d_km, 2), round(max(2.0, (d_km / 12.0) * 60.0), 1)
    direct = max(0.1, haversine_km(start_lat, start_lng, end_lat, end_lng))
    return [s_pt, e_pt], round(direct, 2), round(max(2.0, (direct / 12.0) * 60.0), 1)


async def build_global_transit_routes(
    orig_lat: float, orig_lng: float, dest_lat: float, dest_lng: float,
) -> List[Dict[str, Any]]:
    """Build multimodal KRL/metro routes combining station lookup, rail corridor, and access legs."""
    orig_cands, dest_cands = await asyncio.gather(
        find_candidate_stations_global(orig_lat, orig_lng, target_lat=dest_lat, target_lng=dest_lng),
        find_candidate_stations_global(dest_lat, dest_lng, target_lat=orig_lat, target_lng=orig_lng),
    )
    if not orig_cands or not dest_cands:
        return await build_fallback_transit_drive_route(orig_lat, orig_lng, dest_lat, dest_lng)

    pairs = [
        (so, sd) for so in orig_cands[:3] for sd in dest_cands[:3]
        if so["norm_key"] != sd["norm_key"] and haversine_km(so["lat"], so["lng"], sd["lat"], sd["lng"]) > 0.4
    ] or [(orig_cands[0], dest_cands[1] if len(dest_cands) > 1 else dest_cands[0])]
    pairs.sort(key=lambda p: p[0]["score"] + p[1]["score"])
    top_pairs, seen_o = [], set()
    for so, sd in pairs:
        if so["norm_key"] not in seen_o:
            top_pairs.append((so, sd))
            seen_o.add(so["norm_key"])
        if len(top_pairs) >= 2:
            break

    valid_plans = await resolve_rail_corridor(top_pairs or pairs[:2])
    pool, results, colors = orig_cands + dest_cands, [], ["#f43f5e", "#ec4899"]
    for idx, (st_o, st_d, rail_info) in enumerate(valid_plans[:2]):
        (w1, d1, t1), (w2, d2, t2) = await asyncio.gather(
            fetch_access_leg_route(orig_lat, orig_lng, st_o["lat"], st_o["lng"]),
            fetch_access_leg_route(st_d["lat"], st_d["lng"], dest_lat, dest_lng),
        )
        r_coords = ensure_endpoints(rail_info["coordinates"], [st_o["lat"], st_o["lng"]], [st_d["lat"], st_d["lng"]])
        d_rail = max(0.2, float(rail_info["distance_km"]))
        stops = extract_intermediate_stations(r_coords, pool, st_o, st_d)
        dwell = min(15.0, max(1, len(stops) - 1) * 0.75)
        prefix = "KRL / Transit" if idx == 0 else "Transit Alternatif"
        results.append({
            "id": idx, "label": f"{prefix}: {st_o['name']} ➔ {st_d['name']}",
            "distance_km": round(d1 + d_rail + d2, 2), "duration_minutes": round(t1 + max(3.0, (d_rail / 45.0) * 60.0) + t2 + dwell + 5.0),
            "color": colors[idx % len(colors)], "mode_type": "krl",
            "segments": {
                "first_mile": w1, "rail": r_coords, "last_mile": w2, "first_mile_km": round(d1, 2), "rail_km": round(d_rail, 2), "last_mile_km": round(d2, 2),
                "origin_station": st_o["name"], "dest_station": st_d["name"], "origin_station_coords": [st_o["lat"], st_o["lng"]], "dest_station_coords": [st_d["lat"], st_d["lng"]], "stations_passed": stops,
            },
            "coordinates": w1 + r_coords[1:] + w2[1:],
        })
    if not results:
        return await build_fallback_transit_drive_route(orig_lat, orig_lng, dest_lat, dest_lng)
    return results
