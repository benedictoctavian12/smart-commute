from typing import List, Tuple

from app.ml.air_quality.aq_predictor import predict_ambient_pm25
from app.ml.congestion.congestion_predictor import predict_congestion_multiplier
from app.ml.delay_risk.delay_predictor import predict_delay_probability
from app.schemas.route_schema import TransportOption


def _skill_profile(driver_skill: str) -> Tuple[float, float, str]:
    """Return (speed_multiplier, light_penalty_multiplier, skill_note)."""
    if driver_skill == "pro":
        return 1.35, 0.55, "Skill Pro (Paham celah tikus & manuver cepat)"
    if driver_skill == "beginner":
        return 0.85, 1.25, "Skill Pemula (Jaga jarak aman & hindari selap-selip)"
    return 1.0, 1.0, "Skill Normal (Mengalir ikut arus lalu lintas)"


def _format_aqi_label(exposure_pm25: float, context: str) -> str:
    """Format AQI exposure risk category from predicted PM2.5 (µg/m³)."""
    level = "Sangat Rendah" if exposure_pm25 < 15.0 else ("Rendah" if exposure_pm25 < 35.0 else ("Sedang" if exposure_pm25 < 55.0 else "Tinggi"))
    return f"{level} ({exposure_pm25:.1f} µg/m³ {context})"


def calculate_transport_modes(
    dist_km: float, ff_sec: float, hours: int, dow: int, is_weekend: int,
    is_rush_flag: int, is_rush_corridor: bool, temp_c: float, precip_mm: float,
    wind_kmh: float, traffic_mult: float, hmm_risk: float, selected_mode: str,
    driver_skill: str, available_window: float,
) -> Tuple[List[TransportOption], float, float]:
    """
    Evaluate Car, Motorcycle, and KRL options by fusing predictions from:
    commute_model.joblib, air_quality_model.joblib, and delay_classifier.joblib.
    """
    common_args = dict(
        hour_of_day=hours, day_of_week=dow, distance_km=dist_km,
        free_flow_duration_sec=ff_sec, temperature_c=temp_c,
        precipitation_mm=precip_mm, wind_speed_kmh=wind_kmh,
        is_weekend=is_weekend, is_rush_hour=is_rush_flag,
    )
    car_mult = predict_congestion_multiplier(route_type=0, **common_args)
    moto_mult = predict_congestion_multiplier(route_type=2, **common_args)
    krl_mult = predict_congestion_multiplier(route_type=3, **common_args)

    ambient_pm25 = predict_ambient_pm25(
        hour_of_day=hours, is_weekend=is_weekend, congestion_multiplier=traffic_mult,
        temperature_c=temp_c, precipitation_mm=precip_mm, wind_speed_kmh=wind_kmh,
        is_rush_hour=is_rush_flag,
    )

    speed_mult, light_mult, skill_note = _skill_profile(driver_skill)
    num_intersections = max(2, int(dist_km / 1.5))
    delay_per_light = 2.2 if is_rush_corridor else 1.1

    car_speed = max(11.0, 28.0 / (car_mult ** 0.75)) * speed_mult
    car_dur = (dist_km / car_speed) * 60.0 + (num_intersections * delay_per_light * light_mult) + (8.0 if driver_skill == "pro" else 12.0)
    car_buf = (available_window - car_dur) if available_window > 0 else -25.0
    car_p_late = predict_delay_probability(car_buf, dist_km, precip_mm, 0, car_mult, int(is_rush_corridor), driver_skill, hmm_risk)
    car_pm25 = round(ambient_pm25 * 0.20, 1)

    moto_speed = max(16.0, 39.0 / (moto_mult ** 0.48)) * speed_mult
    motor_dur = (dist_km / moto_speed) * 60.0 + (num_intersections * 0.4 * light_mult) + 4.0
    moto_buf = (available_window - motor_dur) if available_window > 0 else -20.0
    moto_p_late = predict_delay_probability(moto_buf, dist_km, precip_mm, 2, moto_mult, int(is_rush_corridor), driver_skill, hmm_risk)
    motor_pm25 = round(ambient_pm25, 1)

    headway = 5.0 if is_rush_corridor else 9.0
    krl_dur = 18.0 * (0.65 + 0.35 * krl_mult) + headway + ((dist_km / 42.0) * 60.0) + 6.0
    krl_buf = (available_window - krl_dur) if available_window > 0 else 10.0
    krl_p_late = predict_delay_probability(krl_buf, dist_km, precip_mm, 3, krl_mult, int(is_rush_corridor), "normal", hmm_risk * 0.5)
    krl_pm25 = round(ambient_pm25 * 0.45, 1)

    options = [
        TransportOption(
            mode="Sepeda Motor", key="motorcycle", duration_min=round(motor_dur, 1),
            p_late=round(moto_p_late, 2), co2_grams=round(dist_km * 103, 1),
            aqi_risk=_format_aqi_label(motor_pm25, "PM2.5"),
            detail=f"Manuver roda dua (ML {moto_mult:.2f}x). {skill_note}.",
            is_selected=(selected_mode == "motorcycle"),
        ),
        TransportOption(
            mode="Mobil Pribadi", key="car", duration_min=round(car_dur, 1),
            p_late=round(car_p_late, 2), co2_grams=round(dist_km * 192, 1),
            aqi_risk=_format_aqi_label(car_pm25, "- Terfilter AC"),
            detail=f"Kabin berfilter AC (ML {car_mult:.2f}x). {skill_note}.",
            is_selected=(selected_mode == "car"),
        ),
        TransportOption(
            mode="KRL / Transit Rel", key="krl", duration_min=round(krl_dur, 1),
            p_late=round(krl_p_late, 2), co2_grams=round(dist_km * 28, 1),
            aqi_risk=_format_aqi_label(krl_pm25, "- Gerbong AC"),
            detail=f"Jaringan Transit Rel Global (First/Last-Mile ML {krl_mult:.2f}x). Kebal macet jalan raya.",
            is_selected=(selected_mode == "krl"),
        ),
    ]
    return options, car_dur, ambient_pm25
