import asyncio
from datetime import datetime
import httpx
import math
import re
from typing import List, Dict, Any, Optional, Tuple

from app.ml.data_pipeline import log_route_observation
from app.ml.predictor import predict_congestion_multiplier
from app.services.weather_service import WeatherService

OSRM_CAR_URL = "https://router.project-osrm.org/route/v1/driving"
OSM_DE_FOOT_URL = "https://routing.openstreetmap.de/routed-foot/route/v1/foot"
OSM_DE_BIKE_URL = "https://routing.openstreetmap.de/routed-bike/route/v1/bike"
BROUTER_URL = "https://brouter.de/brouter"
PHOTON_REVERSE_URL = "https://photon.komoot.io/reverse"
NOMINATIM_SEARCH_URL = "https://nominatim.openstreetmap.org/search"

HEADERS = {
    "User-Agent": "SmartCommuteDSS/2.0 (Global Multimodal Transit Engine)",
    "Accept": "application/json"
}


def _create_async_client(timeout: float = 8.0) -> httpx.AsyncClient:
    """
    Membuat HTTP client async dengan preferensi IPv4 (0.0.0.0) agar tidak terkena
    hang/timeout akibat routing IPv6 pada jaringan lokal, dengan fallback aman.
    """
    try:
        transport = httpx.AsyncHTTPTransport(local_address="0.0.0.0")
        return httpx.AsyncClient(transport=transport, timeout=timeout, headers=HEADERS)
    except Exception:
        return httpx.AsyncClient(timeout=timeout, headers=HEADERS)


def haversine_km(lat1: float, lng1: float, lat2: float, lng2: float) -> float:
    """Menghitung jarak permukaan bumi (Haversine) dalam kilometer."""
    r = 6371.0
    phi1, phi2 = math.radians(lat1), math.radians(lat2)
    dphi = math.radians(lat2 - lat1)
    dlambda = math.radians(lng2 - lng1)
    a = math.sin(dphi / 2.0) ** 2 + math.cos(phi1) * math.cos(phi2) * math.sin(dlambda / 2.0) ** 2
    return 2.0 * r * math.atan2(math.sqrt(a), math.sqrt(1.0 - a))


def _normalize_station_name(name: str) -> str:
    """Menormalisasi nama stasiun untuk mencegah duplikasi peron/pintu masuk."""
    cleaned = re.sub(r"\s*\((exit|pintu|gate|line|platform|peron|ccl|nel|ewl|nsl|dtl|tel)[^)]*\)", "", name, flags=re.IGNORECASE)
    cleaned = re.sub(r"^(stasiun|station|gare|bahnhof|estación|stazione)\s+", "", cleaned, flags=re.IGNORECASE)
    return cleaned.strip().lower()


def _is_valid_station_name(name: Optional[str]) -> bool:
    """Menyaring label pintu masuk pendek (mis. 'C', 'A1', 'Exit 4') yang bukan nama stasiun utama."""
    if not name:
        return False
    s = name.strip()
    if len(s) <= 2:
        return False
    if re.match(r"^(exit|pintu|gate|entrance|uscita|sortie|ausgang)\s*\d*[a-z]?$", s, flags=re.IGNORECASE):
        return False
    return True


def _is_airport_internal_terminal(name: str) -> bool:
    """Mendeteksi halte skytrain/kalayang internal terminal bandara (mis. Terminal 1/2/3)."""
    return bool(re.match(r"^terminal\s*\d+[a-z]?$", name.strip(), flags=re.IGNORECASE))


async def fetch_osrm(coords_str: str, profile: str = "driving", alternatives: bool = False) -> Dict[str, Any]:
    alt_param = "true" if alternatives else "false"
    base_url = OSM_DE_FOOT_URL if profile == "foot" else OSRM_CAR_URL
    url = f"{base_url}/{coords_str}?overview=full&geometries=geojson&alternatives={alt_param}"
    async with _create_async_client(timeout=7.0) as client:
        try:
            resp = await client.get(url)
            if resp.status_code == 200:
                return resp.json()
        except Exception as e:
            print(f"[OSRM Error] {profile}: {e}")
    return {}


async def fetch_brouter(
    start_lat: float,
    start_lng: float,
    end_lat: float,
    end_lng: float,
    profile: str = "rail",
    alt_idx: int = 0,
    timeout: float = 7.0
) -> Optional[Dict[str, Any]]:
    """
    Memanggil BRouter Global Engine:
    - profile='rail': Menelusuri jalur rel kereta/KRL/MRT/Subway/LRT global sesuai geometri OSM.
    - profile='shortest' / 'trekking': Menelusuri jalan kaki / feeder terpendek ke stasiun tanpa memutar jauh di jalan tol/satu arah.
    """
    lonlats = f"{start_lng:.6f},{start_lat:.6f}|{end_lng:.6f},{end_lat:.6f}"
    url = f"{BROUTER_URL}?lonlats={lonlats}&profile={profile}&alternativeidx={alt_idx}&format=geojson"
    async with _create_async_client(timeout=timeout) as client:
        try:
            resp = await client.get(url)
            if resp.status_code == 200:
                data = resp.json()
                features = data.get("features", [])
                if features:
                    feat = features[0]
                    raw_coords = feat.get("geometry", {}).get("coordinates", [])
                    props = feat.get("properties", {})
                    if len(raw_coords) >= 2:
                        coords_latlng = [[pt[1], pt[0]] for pt in raw_coords]
                        dist_m = float(props.get("track-length") or 0.0)
                        time_s = float(props.get("total-time") or 0.0)
                        return {
                            "coordinates": coords_latlng,
                            "distance_km": dist_m / 1000.0,
                            "duration_min": time_s / 60.0
                        }
        except Exception as e:
            print(f"[BRouter Error] {profile}: {e}")
    return None


async def find_candidate_stations_global(
    lat: float,
    lng: float,
    target_lat: Optional[float] = None,
    target_lng: Optional[float] = None,
    radius_km: int = 18
) -> List[Dict[str, Any]]:
    """
    Mencari kandidat stasiun kereta/KRL/MRT/Subway/Light Rail secara global (Asia, Eropa, Amerika, dll)
    menggunakan Photon Komoot OSM & fallback Nominatim, lalu memberi skor berdasarkan kedekatan
    dan arah menuju tujuan agar tidak memilih stasiun yang berlawanan arah atau terisolasi.
    """
    candidates: List[Dict[str, Any]] = []
    seen_keys = set()

    # 1. Query Photon Reverse Geocoder dengan filter tag kereta/stasiun global
    for rad in (radius_km, 35):
        url = (
            f"{PHOTON_REVERSE_URL}?lat={lat}&lon={lng}&radius={rad}&limit=30"
            f"&osm_tag=railway:station&osm_tag=railway:halt"
            f"&osm_tag=station:subway&osm_tag=station:light_rail"
        )
        async with _create_async_client(timeout=6.0) as client:
            try:
                resp = await client.get(url)
                if resp.status_code == 200:
                    feats = resp.json().get("features", [])
                    for f in feats:
                        props = f.get("properties", {})
                        geom = f.get("geometry", {})
                        coords = geom.get("coordinates", [])
                        if len(coords) < 2:
                            continue
                        s_lng, s_lat = float(coords[0]), float(coords[1])
                        raw_name = props.get("name") or props.get("localname")
                        if not _is_valid_station_name(raw_name):
                            continue

                        norm_key = _normalize_station_name(raw_name)
                        d_orig = haversine_km(lat, lng, s_lat, s_lng)

                        # Hindari duplikasi peron di stasiun yang sama
                        is_dup = False
                        for existing in candidates:
                            if existing["norm_key"] == norm_key or haversine_km(s_lat, s_lng, existing["lat"], existing["lng"]) < 0.25:
                                is_dup = True
                                break
                        if is_dup:
                            continue

                        d_target = haversine_km(s_lat, s_lng, target_lat, target_lng) if (target_lat is not None and target_lng is not None) else 0.0
                        # Penalti untuk halte kalayang internal terminal bandara kecuali titik pengguna memang di dalam bandara (<1.5 km)
                        airport_penalty = 8.0 if (_is_airport_internal_terminal(raw_name) and d_orig > 1.5) else 0.0
                        score = d_orig + (0.28 * d_target) + airport_penalty

                        seen_keys.add(norm_key)
                        candidates.append({
                            "name": raw_name.strip(),
                            "norm_key": norm_key,
                            "lat": s_lat,
                            "lng": s_lng,
                            "dist_km": round(d_orig, 2),
                            "score": score,
                            "city": props.get("city") or props.get("state") or props.get("country") or ""
                        })
                if candidates:
                    break
            except Exception as e:
                print(f"[Photon Station Lookup Error]: {e}")

    # 2. Fallback ke Nominatim jika Photon belum menemukan kandidat
    if not candidates:
        deg = radius_km / 111.0
        viewbox = f"{lng - deg},{lat + deg},{lng + deg},{lat - deg}"
        nom_url = (
            f"{NOMINATIM_SEARCH_URL}?format=jsonv2&q=[railway=station]"
            f"&viewbox={viewbox}&bounded=1&limit=20"
        )
        async with _create_async_client(timeout=6.0) as client:
            try:
                resp = await client.get(nom_url)
                if resp.status_code == 200:
                    for item in resp.json():
                        raw_name = item.get("name") or (item.get("display_name", "").split(",")[0])
                        if not _is_valid_station_name(raw_name):
                            continue
                        s_lat, s_lng = float(item["lat"]), float(item["lon"])
                        d_orig = haversine_km(lat, lng, s_lat, s_lng)
                        d_target = haversine_km(s_lat, s_lng, target_lat, target_lng) if (target_lat is not None and target_lng is not None) else 0.0
                        score = d_orig + (0.28 * d_target)
                        candidates.append({
                            "name": raw_name.strip(),
                            "norm_key": _normalize_station_name(raw_name),
                            "lat": s_lat,
                            "lng": s_lng,
                            "dist_km": round(d_orig, 2),
                            "score": score,
                            "city": ""
                        })
            except Exception as e:
                print(f"[Nominatim Station Lookup Error]: {e}")

    candidates.sort(key=lambda x: x["score"])
    return candidates


async def find_nearest_station_global(lat: float, lng: float, radius_m: int = 15000) -> Optional[Dict[str, Any]]:
    """Kompatibilitas helper untuk mencari satu stasiun terdekat secara global."""
    cands = await find_candidate_stations_global(lat, lng, radius_km=max(8, radius_m // 1000))
    return cands[0] if cands else None


def _ensure_endpoints(coords: List[List[float]], start_pt: List[float], end_pt: List[float]) -> List[List[float]]:
    """
    Memastikan polyline segmen selalu menyambung presisi dari titik awal ke titik akhir
    sehingga tidak ada garis putus atau lompatan aneh di peta.
    """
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


async def fetch_access_leg_route(
    start_lat: float,
    start_lng: float,
    end_lat: float,
    end_lng: float
) -> Tuple[List[List[float]], float, float]:
    """
    Menghitung rute First-Mile (Asal -> Stasiun Keberangkatan) atau Last-Mile (Stasiun Tujuan -> Tujuan).
    Menjalankan BRouter (shortest) dan OSRM (driving) secara paralel, lalu memilih
    rute jalan yang paling langsung/pendek agar:
    1. Tidak memutar jauh mengikuti jalan satu arah / flyover mobil di sekitar stasiun.
    2. Tidak memutar jauh jika jembatan/jalan raya belum memiliki tag trotoar pejalan kaki di OSM.
    """
    coords_str = f"{start_lng:.6f},{start_lat:.6f};{end_lng:.6f},{end_lat:.6f}"
    brouter_task = fetch_brouter(start_lat, start_lng, end_lat, end_lng, profile="shortest", timeout=6.5)
    car_task = fetch_osrm(coords_str, profile="driving", alternatives=False)

    brouter_res, car_res = await asyncio.gather(brouter_task, car_task, return_exceptions=True)

    options: List[Tuple[float, List[List[float]]]] = []

    if isinstance(brouter_res, dict) and brouter_res.get("coordinates") and brouter_res.get("distance_km", 0) > 0:
        options.append((brouter_res["distance_km"], brouter_res["coordinates"]))

    if isinstance(car_res, dict) and car_res.get("routes"):
        r = car_res["routes"][0]
        pts = [[pt[1], pt[0]] for pt in r.get("geometry", {}).get("coordinates", [])]
        dist_km = float(r.get("distance", 0.0)) / 1000.0
        if pts and dist_km > 0:
            options.append((dist_km, pts))

    start_pt = [start_lat, start_lng]
    end_pt = [end_lat, end_lng]

    if options:
        # Pilih rute akses stasiun yang paling efisien (tidak memutar balik)
        options.sort(key=lambda x: x[0])
        best_dist_km, best_coords = options[0]
        final_coords = _ensure_endpoints(best_coords, start_pt, end_pt)
        # Estimasi waktu akses first/last mile (kombinasi jalan kaki / feeder stasiun)
        effective_speed = 4.8 if best_dist_km <= 1.2 else 16.0
        dur_min = max(2.0, (best_dist_km / effective_speed) * 60.0)
        return final_coords, round(best_dist_km, 2), round(dur_min, 1)

    # Fallback ke OSM.de foot jika keduanya gagal
    foot_res = await fetch_osrm(coords_str, profile="foot", alternatives=False)
    if isinstance(foot_res, dict) and foot_res.get("routes"):
        r = foot_res["routes"][0]
        pts = [[pt[1], pt[0]] for pt in r.get("geometry", {}).get("coordinates", [])]
        dist_km = float(r.get("distance", 0.0)) / 1000.0
        if pts and dist_km > 0:
            final_coords = _ensure_endpoints(pts, start_pt, end_pt)
            dur_min = max(2.0, (dist_km / 12.0) * 60.0)
            return final_coords, round(dist_km, 2), round(dur_min, 1)

    # Fallback garis lurus jika semua server rute sedang offline
    direct_km = max(0.1, haversine_km(start_lat, start_lng, end_lat, end_lng))
    dur_min = max(2.0, (direct_km / 12.0) * 60.0)
    return [start_pt, end_pt], round(direct_km, 2), round(dur_min, 1)


def extract_intermediate_stations(
    rail_coords: List[List[float]],
    station_pool: List[Dict[str, Any]],
    st_origin: Dict[str, Any],
    st_dest: Dict[str, Any],
    corridor_threshold_km: float = 0.38
) -> List[Dict[str, Any]]:
    """
    Mendeteksi daftar stasiun yang dilewati secara berurutan di sepanjang jalur rel kereta
    (dari stasiun keberangkatan hingga stasiun tujuan).
    """
    if len(rail_coords) < 2:
        return [
            {"name": st_origin["name"], "lat": st_origin["lat"], "lng": st_origin["lng"], "role": "origin"},
            {"name": st_dest["name"], "lat": st_dest["lat"], "lng": st_dest["lng"], "role": "destination"}
        ]

    # Sampling titik rel agar pencarian cepat walaupun rute antar-kota panjang
    step = max(1, len(rail_coords) // 250)
    sampled_pts = [(idx, rail_coords[idx]) for idx in range(0, len(rail_coords), step)]
    if sampled_pts[-1][0] != len(rail_coords) - 1:
        sampled_pts.append((len(rail_coords) - 1, rail_coords[-1]))

    matched = []
    seen_norms = {st_origin["norm_key"], st_dest["norm_key"]}

    for st in station_pool:
        nkey = st.get("norm_key") or _normalize_station_name(st["name"])
        if nkey in seen_norms:
            continue
        if _is_airport_internal_terminal(st["name"]):
            continue

        best_idx = -1
        best_dist = 999.0
        for idx, pt in sampled_pts:
            d = haversine_km(st["lat"], st["lng"], pt[0], pt[1])
            if d < best_dist:
                best_dist = d
                best_idx = idx

        if best_dist <= corridor_threshold_km:
            seen_norms.add(nkey)
            matched.append((best_idx, {
                "name": st["name"],
                "lat": st["lat"],
                "lng": st["lng"],
                "role": "intermediate"
            }))

    matched.sort(key=lambda x: x[0])
    ordered_middle = [item[1] for item in matched]

    return [
        {"name": st_origin["name"], "lat": st_origin["lat"], "lng": st_origin["lng"], "role": "origin"},
        *ordered_middle,
        {"name": st_dest["name"], "lat": st_dest["lat"], "lng": st_dest["lng"], "role": "destination"}
    ]


async def build_global_transit_routes(
    orig_lat: float,
    orig_lng: float,
    dest_lat: float,
    dest_lng: float
) -> List[Dict[str, Any]]:
    """
    Membangun rute KRL / Kereta / Subway / Metro secara global di seluruh dunia:
    1. Mencari kandidat stasiun terdekat di sekitar titik asal dan tujuan secara paralel.
    2. Menguji pasangan stasiun terbaik pada BRouter Rail Engine untuk mendapatkan geometri rel asli.
    3. Menghitung rute akses First-Mile (Asal -> Stasiun Asal) dan Last-Mile (Stasiun Tujuan -> Tujuan)
       yang presisi dan bebas looping.
    4. Menyertakan titik koordinat stasiun awal, stasiun transit yang dilewati, dan stasiun akhir.
    """
    orig_cands_task = find_candidate_stations_global(orig_lat, orig_lng, target_lat=dest_lat, target_lng=dest_lng)
    dest_cands_task = find_candidate_stations_global(dest_lat, dest_lng, target_lat=orig_lat, target_lng=orig_lng)
    orig_cands, dest_cands = await asyncio.gather(orig_cands_task, dest_cands_task)

    if not orig_cands or not dest_cands:
        # Jika berada di area terpencil tanpa stasiun dalam radius 35 km, fallback rute darat langsung
        c_str = f"{orig_lng},{orig_lat};{dest_lng},{dest_lat}"
        d_car = await fetch_osrm(c_str, profile="driving", alternatives=False)
        if d_car.get("routes"):
            r = d_car["routes"][0]
            coords = [[pt[1], pt[0]] for pt in r["geometry"]["coordinates"]]
            return [{
                "id": 0,
                "label": "Transit: Jalur Darat Langsung (Stasiun Tidak Tersedia di Area Ini)",
                "distance_km": round(r["distance"] / 1000.0, 2),
                "duration_minutes": round(r["duration"] / 60.0),
                "color": "#ef4444",
                "mode_type": "krl",
                "coordinates": coords
            }]
        return []

    # Kumpulkan kandidat pasangan (stasiun_asal, stasiun_tujuan) yang berbeda stasiunnya
    candidate_pairs: List[Tuple[Dict[str, Any], Dict[str, Any]]] = []
    for so in orig_cands[:3]:
        for sd in dest_cands[:3]:
            if so["norm_key"] != sd["norm_key"] and haversine_km(so["lat"], so["lng"], sd["lat"], sd["lng"]) > 0.4:
                candidate_pairs.append((so, sd))

    if not candidate_pairs:
        # Jika titik asal dan tujuan sangat dekat ke stasiun yang sama
        so = orig_cands[0]
        sd = dest_cands[1] if len(dest_cands) > 1 else dest_cands[0]
        candidate_pairs.append((so, sd))

    # Urutkan pasangan berdasarkan kombinasi skor stasiun asal + tujuan dan pilih 2 pasangan stasiun asal berbeda
    candidate_pairs.sort(key=lambda pair: pair[0]["score"] + pair[1]["score"])
    top_pairs = []
    seen_orig = set()
    for so, sd in candidate_pairs:
        if so["norm_key"] not in seen_orig:
            top_pairs.append((so, sd))
            seen_orig.add(so["norm_key"])
        if len(top_pairs) >= 2:
            break
    if not top_pairs:
        top_pairs = candidate_pairs[:2]

    # Uji koneksi jalur rel nyata secara paralel melalui BRouter profile=rail
    rail_tasks = [
        fetch_brouter(so["lat"], so["lng"], sd["lat"], sd["lng"], profile="rail", timeout=8.0)
        for so, sd in top_pairs
    ]
    rail_results = await asyncio.gather(*rail_tasks, return_exceptions=True)

    valid_transit_plans = []
    used_origin_keys = set()

    for (so, sd), rail_res in zip(top_pairs, rail_results):
        if isinstance(rail_res, dict) and rail_res.get("coordinates"):
            # Pastikan rasio jarak rel masuk akal (untuk jaringan subway bawah sungai/teluk seperti NYC/London bisa mencapai 4.5x jarak lurus)
            straight_rail_km = max(0.5, haversine_km(so["lat"], so["lng"], sd["lat"], sd["lng"]))
            if rail_res["distance_km"] <= straight_rail_km * 4.5:
                if not valid_transit_plans or so["norm_key"] not in used_origin_keys:
                    valid_transit_plans.append((so, sd, rail_res))
                    used_origin_keys.add(so["norm_key"])
                if len(valid_transit_plans) >= 2:
                    break

    # Jika belum ada yang lolos filter rasio atau BRouter rail gagal (mis. beda pulau), ambil pasangan terbaik
    if not valid_transit_plans:
        so, sd = top_pairs[0]
        first_res = rail_results[0] if (rail_results and isinstance(rail_results[0], dict)) else None
        if not first_res:
            # Coba sekali lagi dengan profile trekking sebagai jalur koridor penghubung antar stasiun
            first_res = await fetch_brouter(so["lat"], so["lng"], sd["lat"], sd["lng"], profile="trekking", timeout=6.0)
        if not first_res:
            d_km = haversine_km(so["lat"], so["lng"], sd["lat"], sd["lng"])
            first_res = {
                "coordinates": [[so["lat"], so["lng"]], [sd["lat"], sd["lng"]]],
                "distance_km": d_km,
                "duration_min": (d_km / 45.0) * 60.0
            }
        valid_transit_plans.append((so, sd, first_res))

    # Gabungkan pool seluruh stasiun untuk mendeteksi stasiun-stasiun transit yang dilewati
    station_pool = orig_cands + dest_cands

    results = []
    colors = ["#f43f5e", "#ec4899"]

    for idx, (st_origin, st_dest, rail_info) in enumerate(valid_transit_plans[:2]):
        # Hitung First-Mile dan Last-Mile secara paralel
        fm_task = fetch_access_leg_route(orig_lat, orig_lng, st_origin["lat"], st_origin["lng"])
        lm_task = fetch_access_leg_route(st_dest["lat"], st_dest["lng"], dest_lat, dest_lng)
        (walk1_coords, d1_km, t1_min), (walk2_coords, d2_km, t2_min) = await asyncio.gather(fm_task, lm_task)

        rail_coords = _ensure_endpoints(
            rail_info["coordinates"],
            [st_origin["lat"], st_origin["lng"]],
            [st_dest["lat"], st_dest["lng"]]
        )
        d_rail_km = max(0.2, float(rail_info["distance_km"]))
        # Kecepatan rata-rata kereta perkotaan global ~45 km/jam + waktu tunggu peron
        t_rail_min = max(3.0, (d_rail_km / 45.0) * 60.0)

        transit_stops = extract_intermediate_stations(rail_coords, station_pool, st_origin, st_dest)
        num_stops = max(1, len(transit_stops) - 1)
        stop_dwell_min = min(15.0, num_stops * 0.75)

        total_dist = round(d1_km + d_rail_km + d2_km, 2)
        total_time = round(t1_min + t_rail_min + t2_min + stop_dwell_min + 5.0)

        prefix = "KRL / Transit" if idx == 0 else "Transit Alternatif"
        results.append({
            "id": idx,
            "label": f"{prefix}: {st_origin['name']} ➔ {st_dest['name']}",
            "distance_km": total_dist,
            "duration_minutes": total_time,
            "color": colors[idx % len(colors)],
            "mode_type": "krl",
            "segments": {
                "first_mile": walk1_coords,
                "rail": rail_coords,
                "last_mile": walk2_coords,
                "first_mile_km": round(d1_km, 2),
                "rail_km": round(d_rail_km, 2),
                "last_mile_km": round(d2_km, 2),
                "origin_station": st_origin["name"],
                "dest_station": st_dest["name"],
                "origin_station_coords": [st_origin["lat"], st_origin["lng"]],
                "dest_station_coords": [st_dest["lat"], st_dest["lng"]],
                "stations_passed": transit_stops
            },
            "coordinates": walk1_coords + rail_coords[1:] + walk2_coords[1:]
        })

    return results


def _resolve_time_context(departure_time: Optional[str], day_type: str) -> Tuple[int, int, int]:
    """Resolve (hour_of_day, day_of_week, is_weekend) from departure time or current clock."""
    now = datetime.now()
    hour = now.hour
    if departure_time and ":" in departure_time:
        try:
            hour = max(0, min(23, int(departure_time.split(":")[0])))
        except Exception:
            hour = now.hour

    if day_type in ("weekend", "holiday"):
        dow = 6 if day_type == "holiday" else 5
        return hour, dow, 1

    dow = now.weekday() if now.weekday() < 5 else 1
    return hour, dow, 0


def _apply_ml_eta_to_routes(
    routes: List[Dict[str, Any]],
    mode: str,
    weather: Dict[str, Any],
    hour_of_day: int,
    day_of_week: int,
    is_weekend: int,
) -> List[Dict[str, Any]]:
    """Adjust route durations using ML-predicted congestion multiplier and log primary observation."""
    if not routes:
        return routes

    temp_c = float(weather.get("temp", 28.0))
    precip_mm = float(weather.get("precipitation", 0.0))
    wind_kmh = float(weather.get("wind_speed", 12.0))
    w_code = int(weather.get("weather_code", 1))

    for idx, route in enumerate(routes):
        dist_km = max(0.2, float(route.get("distance_km") or 1.0))
        free_flow_min = max(1.0, float(route.get("duration_minutes") or 5.0))
        free_flow_sec = free_flow_min * 60.0

        if mode == "krl":
            rt = 3
        elif mode == "motorcycle":
            rt = 2
        else:
            rt = 0 if idx == 0 else 1

        ml_mult = predict_congestion_multiplier(
            hour_of_day=hour_of_day,
            day_of_week=day_of_week,
            distance_km=dist_km,
            free_flow_duration_sec=free_flow_sec,
            route_type=rt,
            temperature_c=temp_c,
            precipitation_mm=precip_mm,
            wind_speed_kmh=wind_kmh,
            is_weekend=is_weekend,
        )

        if mode == "krl" and isinstance(route.get("segments"), dict):
            seg = route["segments"]
            d_access = float(seg.get("first_mile_km", 0.0)) + float(seg.get("last_mile_km", 0.0))
            d_rail = float(seg.get("rail_km", 0.0))
            total_d = max(0.1, d_access + d_rail)
            access_ratio = min(0.65, max(0.15, d_access / total_d))
            rail_mult = 1.0 + 0.08 * (ml_mult - 1.0)
            effective_mult = access_ratio * ml_mult + (1.0 - access_ratio) * rail_mult
            adjusted_min = max(3, round(free_flow_min * effective_mult))
        else:
            adjusted_min = max(2, round(free_flow_min * ml_mult))

        route["free_flow_minutes"] = round(free_flow_min, 1)
        route["duration_minutes"] = adjusted_min
        route["ml_congestion_multiplier"] = round(ml_mult, 3)
        route["ml_powered"] = True

        if idx == 0:
            log_route_observation(
                hour_of_day=hour_of_day,
                day_of_week=day_of_week,
                distance_km=dist_km,
                free_flow_duration_sec=free_flow_sec,
                route_type=rt,
                temperature_c=temp_c,
                precipitation_mm=precip_mm,
                wind_speed_kmh=wind_kmh,
                weather_code=w_code,
                source="route_preview_telemetry",
            )

    return routes


async def get_route_possibilities(
    origin_coords: List[float],
    dest_coords: List[float],
    mode: str = "car",
    departure_time: Optional[str] = None,
    day_type: str = "weekday",
    weather: Optional[Dict[str, Any]] = None,
) -> List[Dict[str, Any]]:
    orig_lat, orig_lng = origin_coords[0], origin_coords[1]
    dest_lat, dest_lng = dest_coords[0], dest_coords[1]
    live_weather = weather if weather is not None else await WeatherService.get_live_weather(orig_lat, orig_lng)
    hour_of_day, day_of_week, is_weekend = _resolve_time_context(departure_time, day_type)

    # ==========================================================
    # MODA 1: TRANSIT / KERETA / KRL / METRO GLOBAL (MULTIMODA)
    # ==========================================================
    if mode == "krl":
        routes = await build_global_transit_routes(orig_lat, orig_lng, dest_lat, dest_lng)
        return _apply_ml_eta_to_routes(routes, mode, live_weather, hour_of_day, day_of_week, is_weekend)

    # ==========================================================
    # MODA 2: MOBIL PRIBADI (JALAN RAYA & TOL)
    # ==========================================================
    elif mode == "car":
        coords_str = f"{orig_lng},{orig_lat};{dest_lng},{dest_lat}"
        data = await fetch_osrm(coords_str, profile="driving", alternatives=True)

        if not data.get("routes"):
            return []

        routes = data["routes"][:2]
        results = []
        labels = ["Mobil: Rute Utama (Tol / Arteri Cepat)", "Mobil: Rute Alternatif Non-Tol"]
        colors = ["#38bdf8", "#818cf8"]

        for idx, r in enumerate(routes):
            coords = [[pt[1], pt[0]] for pt in r["geometry"]["coordinates"]]
            dist_km = round(r["distance"] / 1000.0, 2)
            dur_mins = round(r["duration"] / 60.0)

            results.append({
                "id": idx,
                "label": labels[idx] if idx < len(labels) else f"Mobil Opsi {idx+1}",
                "distance_km": dist_km,
                "duration_minutes": dur_mins,
                "color": colors[idx],
                "coordinates": coords,
                "mode_type": "car"
            })
        return _apply_ml_eta_to_routes(results, mode, live_weather, hour_of_day, day_of_week, is_weekend)

    # ==========================================================
    # MODA 3: SEPEDA MOTOR (RUTE NON-TOL & JALAN TIKUS NYATA)
    # ==========================================================
    else:
        results = []
        colors = ["#f59e0b", "#d97706", "#b45309"]

        # Rute 1: Jalur Arteri Utama OSRM
        c_str = f"{orig_lng},{orig_lat};{dest_lng},{dest_lat}"
        d1_task = fetch_osrm(c_str, profile="driving", alternatives=False)

        # Rute 2: Jalur Alternatif Non-Tol / Terpendek via BRouter
        brouter_short_task = fetch_brouter(orig_lat, orig_lng, dest_lat, dest_lng, profile="shortest", timeout=6.0)

        # Rute 3: Jalur Alternatif via Waypoint Koridor Samping
        mid_lat2 = (orig_lat * 0.5 + dest_lat * 0.5) + 0.008
        mid_lng2 = (orig_lng * 0.5 + dest_lng * 0.5) - 0.008
        c_str3 = f"{orig_lng},{orig_lat};{mid_lng2},{mid_lat2};{dest_lng},{dest_lat}"
        d3_task = fetch_osrm(c_str3, profile="driving", alternatives=False)

        d1, brouter_short, d3 = await asyncio.gather(d1_task, brouter_short_task, d3_task, return_exceptions=True)

        if isinstance(d1, dict) and d1.get("routes"):
            r = d1["routes"][0]
            results.append({
                "id": 0,
                "label": "Motor: Koridor Arteri Reguler",
                "distance_km": round(r["distance"] / 1000.0, 2),
                "duration_minutes": max(5, round((r["duration"] / 60.0) * 0.8)),
                "color": colors[0],
                "coordinates": [[pt[1], pt[0]] for pt in r["geometry"]["coordinates"]],
                "mode_type": "motorcycle"
            })

        if isinstance(brouter_short, dict) and brouter_short.get("coordinates"):
            dist_km = round(brouter_short["distance_km"], 2)
            results.append({
                "id": len(results),
                "label": "Motor: Jalur Non-Tol / Jalan Pintas",
                "distance_km": dist_km,
                "duration_minutes": max(5, round((dist_km / 32.0) * 60.0)),
                "color": colors[1],
                "coordinates": brouter_short["coordinates"],
                "mode_type": "motorcycle"
            })

        if isinstance(d3, dict) and d3.get("routes"):
            r = d3["routes"][0]
            results.append({
                "id": len(results),
                "label": "Motor: Bypass Koridor Alternatif",
                "distance_km": round(r["distance"] / 1000.0, 2),
                "duration_minutes": max(5, round((r["duration"] / 60.0) * 0.78)),
                "color": colors[2],
                "coordinates": [[pt[1], pt[0]] for pt in r["geometry"]["coordinates"]],
                "mode_type": "motorcycle"
            })

        return _apply_ml_eta_to_routes(results, mode, live_weather, hour_of_day, day_of_week, is_weekend)
