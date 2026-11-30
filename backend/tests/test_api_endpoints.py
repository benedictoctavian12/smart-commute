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
