from datetime import date, timedelta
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
async def test_weather_service_selects_hourly_forecast_for_today():
    ref_today = date(2026, 12, 19)
    sample_response = {
        "current": {
            "time": "2026-12-19T08:00",
            "temperature_2m": 29.0,
            "precipitation": 0.0,
            "rain": 0.0,
            "weather_code": 0,
            "wind_speed_10m": 9.0,
        },
        "hourly": {
            "time": [
                "2026-12-19T07:00",
                "2026-12-19T17:00",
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
        morning = await WeatherService.get_live_weather(
            -6.13,
            106.69,
            departure_time="07:30",
            planned_date="2026-12-19",
            reference_date=ref_today,
        )
        evening = await WeatherService.get_live_weather(
            -6.13,
            106.69,
            departure_time="17:45",
            planned_date="2026-12-19",
            reference_date=ref_today,
        )

    assert morning["condition"] == "Cerah"
    assert morning["temp"] == 26.4
    assert morning["forecast_hour"] == "07:00"
    assert morning["forecast_date"] == "2026-12-19"
    assert morning["forecast_mode"] == "live_forecast"
    assert morning["is_estimated"] is False
    assert morning["source"] == "hourly_forecast"

    assert evening["condition"] == "Hujan Sedang"
    assert evening["rain_mm"] == 4.6
    assert evening["is_raining"] is True
    assert evening["forecast_hour"] == "17:00"
    assert evening["forecast_date"] == "2026-12-19"
    assert evening["forecast_mode"] == "live_forecast"
    assert evening["is_estimated"] is False


@pytest.mark.anyio
async def test_weather_service_selects_target_date_slot_for_next_week():
    ref_today = date(2026, 12, 19)
    next_week = (ref_today + timedelta(days=7)).isoformat()  # 2026-12-26
    sample_response = {
        "current": {
            "time": "2026-12-19T08:00",
            "temperature_2m": 29.0,
            "precipitation": 0.0,
            "rain": 0.0,
            "weather_code": 0,
            "wind_speed_10m": 8.0,
        },
        "hourly": {
            "time": [
                "2026-12-19T07:00",
                f"{next_week}T07:00",
            ],
            "temperature_2m": [27.0, 25.3],
            "precipitation": [0.0, 3.4],
            "rain": [0.0, 3.4],
            "weather_code": [0, 63],
            "wind_speed_10m": [6.5, 14.0],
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
        result = await WeatherService.get_live_weather(
            -6.13,
            106.69,
            departure_time="07:30",
            planned_date=next_week,
            reference_date=ref_today,
        )

    called_url = mock_client.get.call_args.args[0]
    assert "forecast_days=8" in called_url
    assert result["forecast_date"] == next_week
    assert result["forecast_time"] == f"{next_week}T07:00"
    assert result["temp"] == 25.3
    assert result["rain_mm"] == 3.4
    assert result["condition"] == "Hujan Sedang"
    assert result["forecast_mode"] == "live_forecast"
    assert result["is_estimated"] is False


@pytest.mark.anyio
async def test_weather_service_returns_long_range_estimate_beyond_16_days():
    ref_today = date(2026, 12, 19)
    next_month = (ref_today + timedelta(days=30)).isoformat()  # 2027-01-18

    mock_client = AsyncMock()
    with patch("app.services.weather_service.httpx.AsyncClient", return_value=mock_client) as mock_cls:
        result = await WeatherService.get_live_weather(
            -6.13,
            106.69,
            departure_time="08:15",
            planned_date=next_month,
            reference_date=ref_today,
        )

    mock_cls.assert_not_called()
    assert result["forecast_mode"] == "long_range"
    assert result["is_estimated"] is True
    assert result["forecast_date"] == next_month
    assert result["forecast_hour"] == "08:00"
    assert "16 hari" in (result.get("forecast_note") or "")
    assert isinstance(result["temp"], float)
    assert isinstance(result["precipitation"], float)
