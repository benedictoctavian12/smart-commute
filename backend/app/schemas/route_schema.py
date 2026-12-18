import math
from pydantic import BaseModel, Field, field_validator
from typing import List, Optional, Any, Dict


def _validate_lat_lng(coords: List[float]) -> List[float]:
    if len(coords) != 2:
        raise ValueError("Coordinates must contain exactly [lat, lng].")
    lat, lng = float(coords[0]), float(coords[1])
    if not (math.isfinite(lat) and math.isfinite(lng)):
        raise ValueError("Coordinates must be finite numbers.")
    if not (-90.0 <= lat <= 90.0 and -180.0 <= lng <= 180.0):
        raise ValueError("Coordinates out of valid latitude/longitude bounds.")
    return [lat, lng]


# --- Schema untuk Request dari Frontend ---

class RoutePreviewRequest(BaseModel):
    originCoords: List[float] = Field(..., min_length=2, max_length=2)
    destCoords: List[float] = Field(..., min_length=2, max_length=2)
    mode: Optional[str] = "car"

    @field_validator("originCoords", "destCoords")
    @classmethod
    def check_coords(cls, v: List[float]) -> List[float]:
        return _validate_lat_lng(v)

class AnalyzeCommuteRequest(BaseModel):
    originCoords: List[float] = Field(..., min_length=2, max_length=2)
    destCoords: List[float] = Field(..., min_length=2, max_length=2)
    selectedMode: str
    driverSkill: str
    departureTime: str
    dayType: str
    targetArrivalTime: str
    selectedRoute: Optional[Dict[str, Any]] = None

    @field_validator("originCoords", "destCoords")
    @classmethod
    def check_coords(cls, v: List[float]) -> List[float]:
        return _validate_lat_lng(v)


# --- Schema yang Dipakai oleh AnalyticsService ---

class TransportOption(BaseModel):
    mode: str
    key: str
    duration_min: float
    p_late: float
    co2_grams: float
    aqi_risk: str
    detail: str
    is_selected: bool = False
    recommended: Optional[bool] = False

class OptimalTimeRecommendation(BaseModel):
    recommended_departure: str
    saved_minutes: int
    advice: str

class RouteSummary(BaseModel):
    origin_resolved: str
    destination_resolved: str
    distance_km: float
    base_duration_min: float
    weather_live: Dict[str, Any]
    planned_departure: str
    day_status: str
    traffic_status: str
    traffic_factor_desc: str
    optimal_window: OptimalTimeRecommendation
    ml_telemetry: Optional[Dict[str, Any]] = None
