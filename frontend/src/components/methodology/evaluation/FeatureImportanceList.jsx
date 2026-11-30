import React from 'react'

const FEATURE_LABELS = {
  precipitation_mm: 'Precipitation (mm)',
  is_rush_hour: 'Rush Hour Indicator',
  hour_of_day: 'Hour of Day',
  route_type: 'Transport Mode / Route Proxy',
  free_flow_duration_sec: 'Free-Flow Duration (sec)',
  distance_km: 'Route Distance (km)',
  wind_speed_kmh: 'Wind Speed (km/h)',
  temperature_c: 'Temperature (°C)',
  day_of_week: 'Day of Week',
  is_weekend: 'Weekend Indicator',
  congestion_multiplier: 'Congestion Multiplier',
  pm10: 'PM10 Concentration (µg/m³)',
  carbon_monoxide: 'Carbon Monoxide (CO)',
  nitrogen_dioxide: 'Nitrogen Dioxide (NO₂)',
  buffer_minutes: 'Departure Time Buffer (min)',
  driver_skill_code: 'Driver Skill Persona',
}

export function formatTimestamp(isoStr) {
  if (!isoStr) return 'N/A'
  try {
    return new Date(isoStr).toLocaleString('en-US', {
      year: 'numeric',
      month: 'short',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
    })
  } catch {
    return isoStr
  }
}

export default function FeatureImportanceList({ importances, barGradient = 'from-sky-500 to-emerald-400' }) {
  const entries = importances
    ? Object.entries(importances)
        .sort((a, b) => b[1] - a[1])
        .slice(0, 6)
    : []

  if (entries.length === 0) return null

  return (
    <div className="p-4 rounded-xl bg-slate-950/70 border border-slate-800/90 space-y-3">
      <div className="flex items-center justify-between">
        <h4 className="text-xs font-bold uppercase tracking-wider text-slate-300">
          Top Learned Feature Importances
        </h4>
        <span className="text-[11px] font-mono text-slate-500">Weight (%)</span>
      </div>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
        {entries.map(([key, weight]) => {
          const pct = Math.max(0, Math.min(100, Number(weight) * 100))
          return (
            <div key={key} className="space-y-1">
              <div className="flex items-center justify-between text-xs">
                <span className="text-slate-300 font-medium">{FEATURE_LABELS[key] || key}</span>
                <span className="font-mono text-sky-400 font-semibold">{pct.toFixed(1)}%</span>
              </div>
              <div className="w-full h-2 rounded-full bg-slate-900 overflow-hidden border border-slate-800/80">
                <div
                  className={`h-full rounded-full bg-gradient-to-r ${barGradient} transition-all duration-500`}
                  style={{ width: `${Math.max(3, pct)}%` }}
                />
              </div>
            </div>
          )
        })}
      </div>
    </div>
  )
}
