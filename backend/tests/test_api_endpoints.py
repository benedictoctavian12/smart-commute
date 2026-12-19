from unittest.mock import AsyncMock, patch
from fastapi.testclient import TestClient

from app.main import app
from app.middlewares.rate_limiter import reset_rate_limiter


def test_health_endpoint():
    with TestClient(app) as client:
        resp = client.get("/api/health")

    assert resp.status_code == 200
    assert "X-Process-Time" in resp.headers
    body = resp.json()
    assert body["status"] == "healthy"
    assert body["all_models_ready"] is True
    assert body["all_datasets_ready"] is True
    assert body["uptime_seconds"] >= 0.0
    assert body["models_loaded"]["commute_model"] is True
    assert body["models_loaded"]["air_quality_model"] is True
    assert body["models_loaded"]["delay_classifier"] is True


def test_ml_status_endpoint_schema():
    with TestClient(app) as client:
        resp = client.get("/api/ml/status")

    assert resp.status_code == 200
    body = resp.json()
    assert body["active_models_count"] == 3
    for key in ("congestion", "air_quality", "delay_risk"):
        model_info = body["models"][key]
        assert model_info["dataset_size"] > 0
        assert isinstance(model_info["recent_24h_records"], int) and model_info["recent_24h_records"] >= 0
        assert isinstance(model_info["recent_7d_records"], int) and model_info["recent_7d_records"] >= 0
        assert isinstance(model_info["trained_at"], str) and len(model_info["trained_at"]) > 0
        assert model_info["accuracy_pct"] > 0


def test_analyze_endpoint_valid_payload():
    reset_rate_limiter()
    mock_weather = {
        "temp": 29.0, "precipitation": 0.0, "wind_speed": 10.0,
        "weather_code": 1, "is_raining": False, "condition": "Cerah/Berawan",
    }
    payload = {
        "originCoords": [-6.1301, 106.693],
        "destCoords": [-6.2018, 106.7822],
        "selectedMode": "motorcycle",
        "driverSkill": "normal",
        "departureTime": "07:30",
        "dayType": "weekday",
        "targetArrivalTime": "09:00",
        "selectedRoute": {"distance_km": 15.0, "duration_min": 35.0},
    }

    with patch("app.services.weather_service.WeatherService.get_live_weather", new=AsyncMock(return_value=mock_weather)):
        with TestClient(app) as client:
            resp = client.post("/api/analyze", json=payload)

    assert resp.status_code == 200
    assert "X-Process-Time" in resp.headers
    body = resp.json()
    assert "summary" in body
    assert "options" in body
    assert len(body["options"]) >= 3


def test_analyze_endpoint_rejects_invalid_schema():
    reset_rate_limiter()
    with TestClient(app) as client:
        resp = client.post("/api/analyze", json={"originCoords": [-6.13, 106.69]})

    assert resp.status_code == 422


def test_analyze_endpoint_uses_duration_minutes_and_handles_extreme_inputs():
    reset_rate_limiter()
    mock_weather = {
        "temp": None, "precipitation": None, "wind_speed": None,
        "weather_code": None, "is_raining": False, "condition": "Cerah",
    }
    payload = {
        "originCoords": [-6.1301, 106.693],
        "destCoords": [-6.2018, 106.7822],
        "selectedMode": "car",
        "driverSkill": "normal",
        "departureTime": "invalid",
        "dayType": "weekday",
        "targetArrivalTime": "",
        "selectedRoute": {"distance_km": 22.5, "duration_minutes": 48},
    }

    with patch("app.services.weather_service.WeatherService.get_live_weather", new=AsyncMock(return_value=mock_weather)):
        with TestClient(app) as client:
            resp = client.post("/api/analyze", json=payload)

    assert resp.status_code == 200
    body = resp.json()
    assert body["summary"]["distance_km"] == 22.5
    assert body["summary"]["base_duration_min"] == 48.0
    assert len(body["options"]) == 3


def test_analyze_endpoint_rejects_out_of_bounds_coordinates():
    reset_rate_limiter()
    with TestClient(app) as client:
        resp = client.post(
            "/api/analyze",
            json={
                "originCoords": [123.0, 106.69],
                "destCoords": [-6.2, 106.78],
                "selectedMode": "car",
                "driverSkill": "normal",
                "departureTime": "07:30",
                "dayType": "weekday",
                "targetArrivalTime": "09:00",
            },
        )

    assert resp.status_code == 422


def test_analyze_endpoint_supports_optional_planned_date_without_target_arrival():
    reset_rate_limiter()
    mock_weather = {
        "temp": 28.0,
        "precipitation": 0.0,
        "rain_mm": 0.0,
        "wind_speed": 11.0,
        "weather_code": 2,
        "is_raining": False,
        "condition": "Estimasi Normal",
        "forecast_date": "2027-01-20",
        "forecast_hour": "07:00",
        "forecast_mode": "long_range",
        "is_estimated": True,
        "is_fallback": True,
        "forecast_note": "Cuaca di luar rentang prakiraan ~16 hari; memakai estimasi kondisi normal.",
    }
    payload = {
        "originCoords": [-6.1301, 106.693],
        "destCoords": [-6.2018, 106.7822],
        "selectedMode": "krl",
        "driverSkill": "normal",
        "departureTime": "07:30",
        "dayType": "weekday",
        "plannedDate": "2027-01-20",
        "selectedRoute": {"distance_km": 15.0, "duration_minutes": 35.0},
    }

    with patch(
        "app.services.weather_service.WeatherService.get_live_weather",
        new=AsyncMock(return_value=mock_weather),
    ) as mock_weather_fn:
        with TestClient(app) as client:
            resp = client.post("/api/analyze", json=payload)

    assert resp.status_code == 200
    body = resp.json()
    assert body["summary"]["planned_date"] == "2027-01-20"
    assert body["summary"]["weather_live"]["forecast_mode"] == "long_range"
    assert body["summary"]["weather_live"]["is_estimated"] is True
    assert len(body["options"]) == 3
    assert mock_weather_fn.await_args.kwargs["planned_date"] == "2027-01-20"
