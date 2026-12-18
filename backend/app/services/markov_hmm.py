from datetime import datetime
from typing import Any, Dict, Optional, Tuple
import numpy as np

from app.ml.congestion.bpr_simulator import is_rush_hour_flag
from app.ml.congestion.congestion_predictor import get_congestion_status, predict_congestion_multiplier


def parse_hhmm(time_str: Optional[str], default_hour: int = 7, default_minute: int = 30) -> Tuple[int, int]:
    """Safely parse HH:MM string into clamped (hours, minutes)."""
    try:
        parts = str(time_str or "").strip().split(":")
        if len(parts) < 2:
            raise ValueError("Missing colon separator")
        hours = max(0, min(23, int(parts[0])))
        minutes = max(0, min(59, int(parts[1])))
        return hours, minutes
    except Exception:
        return default_hour, default_minute


def parse_time_and_day(time_str: str, day_type: str) -> Tuple[int, int, int, int, int]:
    """Parse HH:MM time string and day_type into (hours, minutes, dow, is_weekend, is_rush)."""
    hours, minutes = parse_hhmm(time_str, default_hour=7, default_minute=30)
    if day_type in ("holiday", "weekend"):
        dow, is_weekend = (6 if day_type == "holiday" else 5), 1
    else:
        now_dow = datetime.now().weekday()
        dow, is_weekend = (now_dow if now_dow < 5 else 2), 0
    return hours, minutes, dow, is_weekend, is_rush_hour_flag(hours, is_weekend)


def get_traffic_multiplier(
    time_str: str, day_type: str, dist_km: float = 15.0,
    base_min: float = 35.0, weather: Optional[dict] = None, route_type: Any = 0,
) -> Tuple[float, str]:
    """Compute ML-predicted traffic congestion multiplier and human-readable flow description."""
    hours, _, dow, is_weekend, is_rush = parse_time_and_day(time_str, day_type)
    w = weather or {}
    temp_c = float(w.get("temp") if w.get("temp") is not None else 28.0)
    precip_mm = float(w.get("precipitation") if w.get("precipitation") is not None else 0.0)
    wind_kmh = float(w.get("wind_speed") if w.get("wind_speed") is not None else 12.0)
    mult = predict_congestion_multiplier(
        hour_of_day=hours, day_of_week=dow, distance_km=dist_km,
        free_flow_duration_sec=max(60.0, float(base_min) * 60.0), route_type=route_type,
        temperature_c=temp_c, precipitation_mm=precip_mm, wind_speed_kmh=wind_kmh,
        is_weekend=is_weekend, is_rush_hour=is_rush,
    )
    rain_tag = " + Rain Impact" if precip_mm > 0.1 else ""
    if day_type == "holiday":
        desc = f"ML Holiday Flow ({mult:.2f}x{rain_tag})"
    elif day_type == "weekend":
        desc = f"ML {'Weekend Leisure Peak' if mult >= 1.25 else 'Weekend Smooth Flow'} ({mult:.2f}x{rain_tag})"
    elif mult >= 1.60:
        desc = f"ML Severe Peak Congestion ({mult:.2f}x • Rush Corridor{rain_tag})"
    elif mult >= 1.35:
        desc = f"ML Moderate-Heavy Traffic ({mult:.2f}x{rain_tag})"
    elif mult >= 1.15:
        desc = f"ML Normal Urban Flow ({mult:.2f}x{rain_tag})"
    else:
        desc = f"ML Free-Flow Corridor ({mult:.2f}x{rain_tag})"
    return round(mult, 3), desc


def compute_markov_hmm_state(traffic_mult: float, weather: Optional[dict], is_rush: bool) -> Dict[str, Any]:
    """Modulate 3-state Markov Chain transition matrix A, stationary pi, and HMM emissions B."""
    w = weather or {}
    c_score = max(0.0, min(1.0, (float(traffic_mult) - 1.0) / 1.45))
    raw_precip = w.get("precipitation")
    precip = max(0.0, float(raw_precip if raw_precip is not None else 0.0))
    r_score = min(1.0, precip / 10.0)
    p = min(0.95, max(0.05, 0.75 * c_score + 0.25 * r_score))

    a00, a01 = max(0.12, 0.78 - 0.58 * p), min(0.55, 0.18 + 0.36 * p)
    a10, a11 = max(0.08, 0.44 - 0.34 * p), 0.36
    a20, a21 = max(0.04, 0.24 - 0.19 * p), max(0.14, 0.40 - 0.20 * p)
    A = np.array([
        [a00, a01, max(0.02, 1.0 - a00 - a01)],
        [a10, a11, max(0.05, 1.0 - a10 - a11)],
        [a20, a21, max(0.10, 1.0 - a20 - a21)],
    ], dtype=float)
    A = A / A.sum(axis=1, keepdims=True)

    pi = np.array([1.0 / 3.0, 1.0 / 3.0, 1.0 / 3.0], dtype=float)
    for _ in range(40):
        pi = pi @ A
    pi = pi / pi.sum()

    rush_shift = 0.05 if is_rush else 0.0
    b0, b1, b2 = min(0.25, 0.07 + 0.08 * r_score + rush_shift), min(0.65, 0.28 + 0.22 * p + rush_shift), min(0.94, 0.62 + 0.26 * p + rush_shift)
    B = np.array([[1.0 - b0, b0], [1.0 - b1, b1], [1.0 - b2, b2]], dtype=float)

    dom = 2 if traffic_mult >= 1.55 else (1 if traffic_mult >= 1.25 else 0)
    obs = 1 if (traffic_mult >= 1.45 or precip > 2.0) else 0
    joint = pi[dom] * B[dom, obs] * A[dom, dom] * B[dom, obs] * A[dom, dom] * B[dom, obs]
    hidden_risk = min(0.98, max(0.04, float(pi[2] + 0.42 * pi[1])))
    try:
        acc = float(get_congestion_status().get("accuracy_pct", 92.0))
    except Exception:
        acc = 92.0

    return {
        "congestion_multiplier": round(float(traffic_mult), 3),
        "model_type": "Multi-Model Hybrid AI Pipeline",
        "model_accuracy_pct": round(acc, 2),
        "stationary_distribution": {"free_flow": round(float(pi[0]), 4), "moderate": round(float(pi[1]), 4), "congested": round(float(pi[2]), 4)},
        "transition_matrix": [[round(float(v), 4) for v in row] for row in A],
        "emission_matrix": [[round(float(v), 4) for v in row] for row in B],
        "joint_likelihood": round(float(joint), 6),
        "hidden_state_risk": round(float(hidden_risk), 4),
    }
