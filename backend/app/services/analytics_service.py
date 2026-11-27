from datetime import datetime
from typing import Any, Dict, Optional

import numpy as np

from app.ml.data_pipeline import is_rush_hour_flag, log_route_observation
from app.ml.predictor import get_model_status, predict_congestion_multiplier
from app.schemas.route_schema import (
    OptimalTimeRecommendation,
    RouteSummary,
    TransportOption,
)


class AnalyticsService:
    @staticmethod
    def _parse_time_and_day(time_str: str, day_type: str):
        hours, minutes = map(int, time_str.split(":"))
        hours = max(0, min(23, hours))
        if day_type == "holiday":
            dow = 6
            is_weekend = 1
        elif day_type == "weekend":
            dow = 5
            is_weekend = 1
        else:
            now_dow = datetime.now().weekday()
            dow = now_dow if now_dow < 5 else 2
            is_weekend = 0
        is_rush = is_rush_hour_flag(hours, is_weekend)
        return hours, minutes, dow, is_weekend, is_rush

    @staticmethod
    def get_traffic_multiplier(
        time_str: str,
        day_type: str,
        dist_km: float = 15.0,
        base_min: float = 35.0,
        weather: Optional[dict] = None,
        route_type: Any = 0,
    ):
        """
        Compute ML-predicted traffic congestion multiplier using RandomForestRegressor
        trained on temporal, route-complexity, and live meteorological features.
        """
        hours, _, dow, is_weekend, is_rush = AnalyticsService._parse_time_and_day(time_str, day_type)
        w = weather or {}
        temp_c = float(w.get("temp", 28.0))
        precip_mm = float(w.get("precipitation", 0.0))
        wind_kmh = float(w.get("wind_speed", 12.0))
        ff_sec = max(60.0, float(base_min) * 60.0)

        traffic_mult = predict_congestion_multiplier(
            hour_of_day=hours,
            day_of_week=dow,
            distance_km=dist_km,
            free_flow_duration_sec=ff_sec,
            route_type=route_type,
            temperature_c=temp_c,
            precipitation_mm=precip_mm,
            wind_speed_kmh=wind_kmh,
            is_weekend=is_weekend,
            is_rush_hour=is_rush,
        )

        weather_tag = " + Rain Impact" if precip_mm > 0.1 else ""
        if day_type == "holiday":
            desc = f"ML Holiday Flow ({traffic_mult:.2f}x{weather_tag})"
        elif day_type == "weekend":
            flow_label = "Weekend Leisure Peak" if traffic_mult >= 1.25 else "Weekend Smooth Flow"
            desc = f"ML {flow_label} ({traffic_mult:.2f}x{weather_tag})"
        elif traffic_mult >= 1.60:
            desc = f"ML Severe Peak Congestion ({traffic_mult:.2f}x • Rush Corridor{weather_tag})"
        elif traffic_mult >= 1.35:
            desc = f"ML Moderate-Heavy Traffic ({traffic_mult:.2f}x{weather_tag})"
        elif traffic_mult >= 1.15:
            desc = f"ML Normal Urban Flow ({traffic_mult:.2f}x{weather_tag})"
        else:
            desc = f"ML Free-Flow Corridor ({traffic_mult:.2f}x{weather_tag})"

        return round(traffic_mult, 3), desc

    @staticmethod
    def compute_markov_hmm_state(traffic_mult: float, weather: dict, is_rush: bool) -> Dict[str, Any]:
        """
        Modulate 3-state Markov Chain (Free-Flow, Moderate, Congested) transition matrix A,
        stationary distribution pi, and HMM emission probabilities B using the ML-predicted
        congestion multiplier and live weather telemetry.
        """
        c_score = max(0.0, min(1.0, (float(traffic_mult) - 1.0) / 1.45))
        precip = max(0.0, float(weather.get("precipitation", 0.0)))
        r_score = min(1.0, precip / 10.0)
        p = min(0.95, max(0.05, 0.75 * c_score + 0.25 * r_score))

        # Row-stochastic 3x3 Transition Matrix A: [Free-Flow, Moderate, Congested]
        a00 = max(0.12, 0.78 - 0.58 * p)
        a01 = min(0.55, 0.18 + 0.36 * p)
        a02 = max(0.02, 1.0 - a00 - a01)

        a10 = max(0.08, 0.44 - 0.34 * p)
        a11 = 0.36
        a12 = max(0.05, 1.0 - a10 - a11)

        a20 = max(0.04, 0.24 - 0.19 * p)
        a21 = max(0.14, 0.40 - 0.20 * p)
        a22 = max(0.10, 1.0 - a20 - a21)

        A = np.array(
            [
                [a00, a01, a02],
                [a10, a11, a12],
                [a20, a21, a22],
            ],
            dtype=float,
        )
        A = A / A.sum(axis=1, keepdims=True)

        # Stationary distribution pi satisfying pi @ A = pi via power iteration
        pi = np.array([1.0 / 3.0, 1.0 / 3.0, 1.0 / 3.0], dtype=float)
        for _ in range(40):
            pi = pi @ A
        pi = pi / pi.sum()

        # HMM Emission Matrix B: P(Observation in [On-Time, Delayed] | Hidden State)
        rush_shift = 0.05 if is_rush else 0.0
        b_free_delay = min(0.25, 0.07 + 0.08 * r_score + rush_shift)
        b_mod_delay = min(0.65, 0.28 + 0.22 * p + rush_shift)
        b_cong_delay = min(0.94, 0.62 + 0.26 * p + rush_shift)

        B = np.array(
            [
                [1.0 - b_free_delay, b_free_delay],
                [1.0 - b_mod_delay, b_mod_delay],
                [1.0 - b_cong_delay, b_cong_delay],
            ],
            dtype=float,
        )

        # 3-step joint likelihood P(Y; X) along dominant ML-indicated state trajectory
        dominant_state = 2 if traffic_mult >= 1.55 else (1 if traffic_mult >= 1.25 else 0)
        obs_idx = 1 if (traffic_mult >= 1.45 or precip > 2.0) else 0
        joint_likelihood = (
            pi[dominant_state]
            * B[dominant_state, obs_idx]
            * A[dominant_state, dominant_state]
            * B[dominant_state, obs_idx]
            * A[dominant_state, dominant_state]
            * B[dominant_state, obs_idx]
        )

        hidden_state_risk = min(0.98, max(0.04, float(pi[2] + 0.42 * pi[1])))

        try:
            model_acc = float(get_model_status().get("accuracy_pct", 90.0))
        except Exception:
            model_acc = 90.0

        return {
            "congestion_multiplier": round(float(traffic_mult), 3),
            "model_type": "Random Forest Regressor",
            "model_accuracy_pct": round(model_acc, 2),
            "stationary_distribution": {
                "free_flow": round(float(pi[0]), 4),
                "moderate": round(float(pi[1]), 4),
                "congested": round(float(pi[2]), 4),
            },
            "transition_matrix": [[round(float(val), 4) for val in row] for row in A],
            "emission_matrix": [[round(float(val), 4) for val in row] for row in B],
            "joint_likelihood": round(float(joint_likelihood), 6),
            "hidden_state_risk": round(float(hidden_state_risk), 4),
        }

    @staticmethod
    def evaluate_options(
        dist_km: float,
        base_min: float,
        weather: dict,
        selected_mode: str,
        driver_skill: str,
        departure_time: str,
        day_type: str,
        target_arrival_time: str,
        origin_display: str,
        dest_display: str,
    ):
        hours, _, dow, is_weekend, is_rush_flag = AnalyticsService._parse_time_and_day(departure_time, day_type)
        temp_c = float(weather.get("temp", 28.0))
        precip_mm = float(weather.get("precipitation", 0.0))
        wind_kmh = float(weather.get("wind_speed", 12.0))
        w_code = int(weather.get("weather_code", 1))
        ff_sec = max(60.0, float(base_min) * 60.0)

        # 1. ML-predicted congestion multiplier for selected mode & corridor
        traffic_mult, traffic_desc = AnalyticsService.get_traffic_multiplier(
            departure_time,
            day_type,
            dist_km=dist_km,
            base_min=base_min,
            weather=weather,
            route_type=selected_mode,
        )
        car_ml_mult = predict_congestion_multiplier(
            hour_of_day=hours,
            day_of_week=dow,
            distance_km=dist_km,
            free_flow_duration_sec=ff_sec,
            route_type=0,
            temperature_c=temp_c,
            precipitation_mm=precip_mm,
            wind_speed_kmh=wind_kmh,
            is_weekend=is_weekend,
            is_rush_hour=is_rush_flag,
        )
        moto_ml_mult = predict_congestion_multiplier(
            hour_of_day=hours,
            day_of_week=dow,
            distance_km=dist_km,
            free_flow_duration_sec=ff_sec,
            route_type=2,
            temperature_c=temp_c,
            precipitation_mm=precip_mm,
            wind_speed_kmh=wind_kmh,
            is_weekend=is_weekend,
            is_rush_hour=is_rush_flag,
        )
        krl_ml_mult = predict_congestion_multiplier(
            hour_of_day=hours,
            day_of_week=dow,
            distance_km=dist_km,
            free_flow_duration_sec=ff_sec,
            route_type=3,
            temperature_c=temp_c,
            precipitation_mm=precip_mm,
            wind_speed_kmh=wind_kmh,
            is_weekend=is_weekend,
            is_rush_hour=is_rush_flag,
        )

        is_rush = traffic_mult >= 1.38
        hmm_state = AnalyticsService.compute_markov_hmm_state(traffic_mult, weather, is_rush)
        hmm_risk = hmm_state["hidden_state_risk"]

        # Log live route observation into ML telemetry dataset
        log_route_observation(
            hour_of_day=hours,
            day_of_week=dow,
            distance_km=dist_km,
            free_flow_duration_sec=ff_sec,
            route_type=selected_mode,
            temperature_c=temp_c,
            precipitation_mm=precip_mm,
            wind_speed_kmh=wind_kmh,
            weather_code=w_code,
            source="analyze_telemetry",
        )

        # Simpang lampu merah & penalti per lampu
        num_intersections = max(2, int(dist_km / 1.5))
        delay_per_light = 2.2 if is_rush else 1.1

        # Kualitas Udara Ambien
        ambient_pm25 = int(90 * traffic_mult)

        # Persona Skill
        if driver_skill == "pro":
            speed_mult = 1.35
            light_penalty_mult = 0.55
            late_relief = 0.20
            skill_note = "Skill Pro (Paham celah tikus & manuver cepat)"
        elif driver_skill == "beginner":
            speed_mult = 0.85
            light_penalty_mult = 1.25
            late_relief = -0.15
            skill_note = "Skill Pemula (Jaga jarak aman & hindari selap-selip)"
        else:
            speed_mult = 1.0
            light_penalty_mult = 1.0
            late_relief = 0.0
            skill_note = "Skill Normal (Mengalir ikut arus lalu lintas)"

        # Hitung jendela waktu tersedia
        dep_h, dep_m = map(int, departure_time.split(":"))
        tar_h, tar_m = map(int, target_arrival_time.split(":"))
        available_window = (tar_h * 60 + tar_m) - (dep_h * 60 + dep_m)

        # ==========================================
        # MODA 1: MOBIL PRIBADI (ML-Powered ETA + HMM Risk)
        # ==========================================
        car_speed = max(11.0, 28.0 / (car_ml_mult ** 0.75)) * speed_mult
        car_drive_min = (dist_km / car_speed) * 60.0
        car_lights = num_intersections * delay_per_light * light_penalty_mult
        parking_time = 8.0 if driver_skill == "pro" else 12.0
        car_dur = car_drive_min + car_lights + parking_time

        if available_window > 0:
            car_buffer = available_window - car_dur
            if car_buffer < 0:
                car_p_late = min(0.99, 0.86 + 0.12 * hmm_risk)
            elif car_buffer < 15:
                car_p_late = min(0.95, max(0.15, 0.45 + 0.35 * hmm_risk - late_relief))
            else:
                car_p_late = min(0.75, max(0.04, 0.10 + 0.25 * hmm_risk - late_relief))
        else:
            car_p_late = 0.99

        car_pm25 = round(ambient_pm25 * 0.20, 1)

        # ==========================================
        # MODA 2: SEPEDA MOTOR (ML-Powered ETA + HMM Risk)
        # ==========================================
        moto_speed = max(16.0, 39.0 / (moto_ml_mult ** 0.48)) * speed_mult
        moto_drive_min = (dist_km / moto_speed) * 60.0
        moto_lights = num_intersections * 0.4 * light_penalty_mult
        motor_dur = moto_drive_min + moto_lights + 4.0

        if available_window > 0:
            moto_buffer = available_window - motor_dur
            if moto_buffer < 0:
                moto_p_late = min(0.98, 0.82 + 0.14 * hmm_risk)
            elif moto_buffer < 10:
                moto_p_late = min(0.90, max(0.10, 0.32 + 0.28 * hmm_risk - late_relief))
            else:
                moto_p_late = min(0.60, max(0.04, 0.08 + 0.18 * hmm_risk - late_relief))
        else:
            moto_p_late = 0.95

        motor_pm25 = ambient_pm25

        # ==========================================
        # MODA 3: KRL COMMUTER LINE (Access Leg ML + Grade-Separated Rail)
        # ==========================================
        headway = 5.0 if is_rush else 9.0
        rail_speed = 42.0
        rail_dur = (dist_km / rail_speed) * 60.0
        access_delay = 18.0 * (0.65 + 0.35 * krl_ml_mult)
        krl_dur = access_delay + headway + rail_dur + 6.0
        krl_p_late = round(min(0.45, max(0.06, 0.08 + 0.14 * hmm_risk)), 2)
        krl_pm25 = round(ambient_pm25 * 0.45, 1)

        raw_options = [
            TransportOption(
                mode="Sepeda Motor",
                key="motorcycle",
                duration_min=round(motor_dur, 1),
                p_late=round(moto_p_late, 2),
                co2_grams=round(dist_km * 103, 1),
                aqi_risk=f"Tinggi ({motor_pm25} µg/m³ PM2.5)",
                detail=f"Manuver roda dua (ML {moto_ml_mult:.2f}x). {skill_note}.",
                is_selected=(selected_mode == "motorcycle"),
            ),
            TransportOption(
                mode="Mobil Pribadi",
                key="car",
                duration_min=round(car_dur, 1),
                p_late=round(car_p_late, 2),
                co2_grams=round(dist_km * 192, 1),
                aqi_risk=f"Sangat Rendah ({car_pm25} µg/m³ - Terfilter AC)",
                detail=f"Kabin berfilter AC (ML {car_ml_mult:.2f}x). {skill_note}.",
                is_selected=(selected_mode == "car"),
            ),
            TransportOption(
                mode="KRL / Transit Rel",
                key="krl",
                duration_min=round(krl_dur, 1),
                p_late=krl_p_late,
                co2_grams=round(dist_km * 28, 1),
                aqi_risk=f"Rendah ({krl_pm25} µg/m³ - Gerbong AC)",
                detail=f"Jaringan Transit Rel Global (First/Last-Mile ML {krl_ml_mult:.2f}x). Kebal macet jalan raya.",
                is_selected=(selected_mode == "krl"),
            ),
        ]

        best_opt = min(raw_options, key=lambda x: (x.p_late * 0.65 + (x.co2_grams / 1000) * 0.35))
        for opt in raw_options:
            opt.recommended = opt.key == best_opt.key

        # 4. Rekomendasi Jam Berangkat Cerdas (Optimal Departure Window)
        earlier_time = f"{max(5, dep_h - 1):02d}:{dep_m:02d}"
        earlier_mult, _ = AnalyticsService.get_traffic_multiplier(
            earlier_time,
            day_type,
            dist_km=dist_km,
            base_min=base_min,
            weather=weather,
            route_type=selected_mode,
        )
        saved_mins = int(car_dur * (traffic_mult - earlier_mult) / max(1.0, traffic_mult)) if traffic_mult > 1.25 else 0

        opt_rec = OptimalTimeRecommendation(
            recommended_departure=earlier_time if saved_mins > 10 else departure_time,
            saved_minutes=max(0, saved_mins),
            advice=(
                f"Berangkat sebelum puncak jam kerja ({earlier_time}) menghemat ~{saved_mins} menit di jalan."
                if saved_mins > 10
                else "Waktu keberangkatan Anda sudah berada di luar jam macet parah."
            ),
        )

        summary = RouteSummary(
            origin_resolved=origin_display,
            destination_resolved=dest_display,
            distance_km=round(dist_km, 2),
            base_duration_min=round(base_min, 1),
            weather_live=weather,
            planned_departure=f"{departure_time} WIB",
            day_status="Hari Kerja (Weekday)" if day_type == "weekday" else ("Akhir Pekan" if day_type == "weekend" else "Hari Libur"),
            traffic_status="Macet Padat" if is_rush else "Lancar / Normal",
            traffic_factor_desc=traffic_desc,
            optimal_window=opt_rec,
            ml_telemetry=hmm_state,
        )

        return summary, raw_options
