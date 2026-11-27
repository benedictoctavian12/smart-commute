import httpx
from app.core.config import settings


class WeatherService:
    @staticmethod
    async def get_live_weather(lat: float, lng: float):
        url = (
            f"{settings.WEATHER_URL}?latitude={lat}&longitude={lng}"
            "&current=temperature_2m,precipitation,weather_code,wind_speed_10m&timezone=auto"
        )
        try:
            transport = httpx.AsyncHTTPTransport(local_address="0.0.0.0")
            client = httpx.AsyncClient(transport=transport, timeout=5.0)
        except Exception:
            client = httpx.AsyncClient(timeout=5.0)

        async with client:
            try:
                res = await client.get(url)
                data = res.json()
                curr = data.get("current", {})
                precip = float(curr.get("precipitation", 0.0) or 0.0)
                wind_speed = float(curr.get("wind_speed_10m", 12.0) or 12.0)
                weather_code = int(curr.get("weather_code", 1) or 1)
                return {
                    "temp": float(curr.get("temperature_2m", 28) or 28),
                    "precipitation": precip,
                    "wind_speed": wind_speed,
                    "weather_code": weather_code,
                    "is_raining": precip > 0.1,
                    "condition": "Hujan Lebat" if precip > 5.0 else ("Gerimis" if precip > 0.1 else "Cerah/Berawan"),
                }
            except Exception:
                return {
                    "temp": 28,
                    "precipitation": 0.0,
                    "wind_speed": 12.0,
                    "weather_code": 1,
                    "is_raining": False,
                    "condition": "Cerah (Default)",
                }
