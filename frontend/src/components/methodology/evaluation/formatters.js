export const SHORT_FEATURE_LABELS = {
  precipitation_mm: 'Hujan',
  is_rush_hour: 'Jam Sibuk',
  hour_of_day: 'Jam',
  route_type: 'Moda',
  free_flow_duration_sec: 'Durasi',
  distance_km: 'Jarak',
  wind_speed_kmh: 'Angin',
  temperature_c: 'Suhu',
  day_of_week: 'Hari',
  is_weekend: 'Weekend',
  congestion_multiplier: 'Macet',
  pm10: 'PM10',
  carbon_monoxide: 'CO',
  nitrogen_dioxide: 'NO₂',
  buffer_minutes: 'Buffer',
  driver_skill_code: 'Gaya',
  hmm_risk: 'HMM Risk',
  traffic_multiplier: 'Lalu Lintas',
}

export function toSafeNumber(val, fallback = 0) {
  if (val === null || val === undefined || val === '') return fallback
  const num = Number(val)
  return Number.isFinite(num) ? num : fallback
}

export function formatFixedMetric(val, digits = 2, fallback = 0) {
  return toSafeNumber(val, fallback).toFixed(digits)
}

export function formatSafeInt(val, fallback = 0) {
  return Math.max(0, Math.round(toSafeNumber(val, fallback)))
}

export function formatTimestamp(isoStr) {
  if (!isoStr) return 'N/A'
  try {
    const date = new Date(isoStr)
    if (Number.isNaN(date.getTime())) return String(isoStr)
    return date.toLocaleString('en-US', {
      year: 'numeric',
      month: 'short',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
    })
  } catch {
    return String(isoStr)
  }
}
