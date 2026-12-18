import { toSafeNumber } from './formatters'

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

export default function FeatureImportanceList({ importances, barTone = 'emerald' }) {
  const entries = importances
    ? Object.entries(importances)
        .map(([k, v]) => [k, toSafeNumber(v, 0)])
        .sort((a, b) => b[1] - a[1])
        .slice(0, 6)
    : []

  if (entries.length === 0) return null

  const barColor = barTone === 'amber' ? 'bg-amber-500/80' : 'bg-emerald-500/80'

  return (
    <div className="p-4 bg-[#101318] space-y-3">
      <div className="flex items-center justify-between text-[11px] text-zinc-400">
        <span className="font-medium uppercase tracking-wider">Top Feature Importances</span>
        <span className="font-mono text-zinc-500">Bobot (%)</span>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-x-6 gap-y-2.5">
        {entries.map(([key, weight]) => {
          const pct = Math.max(0, Math.min(100, toSafeNumber(weight, 0) * 100))
          return (
            <div key={key} className="space-y-1">
              <div className="flex items-center justify-between text-xs">
                <span className="text-zinc-300 truncate pr-2">
                  {FEATURE_LABELS[key] || key}
                </span>
                <span className="font-mono text-zinc-200 tabular-nums shrink-0">
                  {pct.toFixed(1)}%
                </span>
              </div>
              <div className="w-full h-1.5 rounded-full bg-white/[0.06] overflow-hidden">
                <div
                  className={`h-full rounded-full transition-all duration-500 ${barColor}`}
                  style={{ width: `${Math.max(4, pct)}%` }}
                />
              </div>
            </div>
          )
        })}
      </div>
    </div>
  )
}
