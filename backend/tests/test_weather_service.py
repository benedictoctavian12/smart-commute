from unittest.mock import AsyncMock, MagicMock, patch
import pytest

from app.services.weather_service import WeatherService, classify_weather_condition


def test_classify_weather_condition_wmo_and_rain_mapping():
    assert classify_weather_condition(0, 0.0) == "Cerah"
    assert classify_weather_condition(1, 0.0) == "Berawan Sebagian"
    assert classify_weather_condition(2, 0.0) == "Berawan Sebagian"
    assert classify_weather_condition(3, 0.0) == "Berawan / Mendung"
    assert classify_weather_condition(45, 0.0) == "Berkabut"
    assert classify_weather_condition(51, 0.3) == "Gerimis / Hujan Ringan"
    assert classify_weather_condition(63, 3.2) == "Hujan Sedang"
    assert classify_weather_condition(65, 8.1) == "Hujan Lebat"
    assert classify_weather_condition(95, 12.5) == "Hujan Lebat / Badai"
    assert classify_weather_condition(1, 3.0) == "Hujan Sedang"


@pytest.mark.anyio
async def test_weather_service_selects_hourly_forecast_by_departure_time():
    sample_response = {
        "current": {
            "time": "2026-12-18T08:00",
            "temperature_2m": 29.0,
            "precipitation": 0.0,
            "rain": 0.0,
            "weather_code": 0,
            "wind_speed_10m": 9.0,
        },
        "hourly": {
            "time": [
                "2026-12-18T07:00",
                "2026-12-18T17:00",
            ],
            "temperature_2m": [26.4, 30.8],
            "precipitation": [0.0, 4.6],
            "rain": [0.0, 4.6],
            "weather_code": [0, 63],
            "wind_speed_10m": [7.5, 16.2],
        },
    }

    mock_resp = MagicMock()
    mock_resp.raise_for_status.return_value = None
    mock_resp.json.return_value = sample_response

    mock_client = AsyncMock()
    mock_client.get = AsyncMock(return_value=mock_resp)
    mock_client.__aenter__ = AsyncMock(return_value=mock_client)
    mock_client.__aexit__ = AsyncMock(return_value=None)

    with patch("app.services.weather_service.httpx.AsyncClient", return_value=mock_client):
        morning = await WeatherService.get_live_weather(-6.13, 106.69, departure_time="07:30")
        evening = await WeatherService.get_live_weather(-6.13, 106.69, departure_time="17:45")

    assert morning["condition"] == "Cerah"
    assert morning["temp"] == 26.4
    assert morning["forecast_hour"] == "07:00"
    assert morning["source"] == "hourly_forecast"

    assert evening["condition"] == "Hujan Sedang"
    assert evening["rain_mm"] == 4.6
    assert evening["is_raining"] is True
    assert evening["forecast_hour"] == "17:00"
    assert evening["source"] == "hourly_forecast"
