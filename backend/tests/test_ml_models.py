import math

from app.ml.air_quality import aq_predictor
from app.ml.congestion import congestion_predictor
from app.ml.delay_risk import delay_predictor
from app.ml.predictor import (
    initialize_ml_engine,
    predict_ambient_pm25,
    predict_congestion_multiplier,
    predict_delay_probability,
)


def test_all_three_joblib_models_load_into_memory():
    status = initialize_ml_engine()

    assert congestion_predictor._model is not None
    assert aq_predictor._aq_model is not None
    assert delay_predictor._delay_model is not None
    assert status["active_models_count"] == 3
    assert set(status["models"].keys()) == {"congestion", "air_quality", "delay_risk"}


def test_congestion_model_predictions_valid_range():
    initialize_ml_engine()
    pred_offpeak = predict_congestion_multiplier(
        hour_of_day=11, day_of_week=2, distance_km=12.0,
        free_flow_duration_sec=1200.0, route_type="car",
        temperature_c=29.0, precipitation_mm=0.0, wind_speed_kmh=10.0,
    )
    pred_rush_rain = predict_congestion_multiplier(
        hour_of_day=8, day_of_week=1, distance_km=18.0,
        free_flow_duration_sec=2100.0, route_type="car",
        temperature_c=25.0, precipitation_mm=8.5, wind_speed_kmh=18.0,
    )

    for pred in (pred_offpeak, pred_rush_rain):
        assert not math.isnan(pred)
        assert pred >= 1.0
        assert pred <= 3.0


def test_air_quality_model_predictions_valid_range():
    initialize_ml_engine()
    pm25 = predict_ambient_pm25(
        hour_of_day=8, is_weekend=0, congestion_multiplier=1.65,
        temperature_c=30.0, precipitation_mm=0.0, wind_speed_kmh=8.0,
    )

    assert not math.isnan(pm25)
    assert pm25 >= 0.0
    assert pm25 <= 250.0


def test_delay_classifier_probability_within_unit_interval():
    initialize_ml_engine()
    p_tight = predict_delay_probability(
        buffer_minutes=-10.0, distance_km=15.0, precipitation_mm=6.0,
        route_type="car", congestion_multiplier=1.8, is_rush_hour=1, driver_skill="beginner",
    )
    p_relaxed = predict_delay_probability(
        buffer_minutes=45.0, distance_km=8.0, precipitation_mm=0.0,
        route_type="krl", congestion_multiplier=1.1, is_rush_hour=0, driver_skill="pro",
    )

    for prob in (p_tight, p_relaxed):
        assert not math.isnan(prob)
        assert 0.0 <= prob <= 1.0
    assert p_tight > p_relaxed
