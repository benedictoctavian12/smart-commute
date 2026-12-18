import { toSafeNumber } from './formatters'

const FEATURE_LABELS = {
  precipitation_mm: 'Curah Hujan (mm)',
  is_rush_hour: 'Jam Sibuk (Rush Hour)',
  hour_of_day: 'Jam Keberangkatan',
  route_type: 'Moda / Koridor Rute',
  free_flow_duration_sec: 'Durasi Free-Flow',
  distance_km: 'Jarak Rute (km)',
  wind_speed_kmh: 'Kecepatan Angin',
  temperature_c: 'Suhu Udara (°C)',
  day_of_week: 'Hari (Weekday/End)',
  is_weekend: 'Akhir Pekan',
  congestion_multiplier: 'Indeks Kemacetan',
  pm10: 'Konsentrasi PM10',
  carbon_monoxide: 'Karbon Monoksida (CO)',
  nitrogen_dioxide: 'Nitrogen Dioksida (NO₂)',
  buffer_minutes: 'Buffer Waktu Tiba',
  driver_skill_code: 'Gaya Berkendara',
  hmm_risk: 'Risiko HMM',
  traffic_multiplier: 'Pengali Lalu Lintas',
}

export default function FeatureImportanceList({ importances, barTone = 'emerald' }) {
  const entries = importances
    ? Object.entries(importances)
        .map(([k, v]) => [k, toSafeNumber(v, 0)])
        .sort((a, b) => b[1] - a[1])
        .slice(0, 6)
    : []

  if (entries.length === 0) return null

  const maxWeight = Math.max(...entries.map(([, w]) => w), 0.01)
  const fillHex = barTone === 'amber' ? '#f59e0b' : '#10b981'
  const topBadgeClass =
    barTone === 'amber'
      ? 'bg-amber-500/15 border-amber-500/35 text-amber-300'
      : 'bg-emerald-500/15 border-emerald-500/35 text-emerald-300'

  return (
    <div className="p-4 bg-[#101318] space-y-3">
      <div className="flex items-center justify-between text-[11px]">
        <span className="font-medium uppercase tracking-wider text-zinc-400">
          Feature Importance Chart
        </span>
        <span className="font-mono text-[10px] text-zinc-500">
          Kontribusi Relatif (%)
        </span>
      </div>

      {/* Animated SVG Horizontal Bar Chart */}
      <div className="space-y-2">
        {entries.map(([key, weight], idx) => {
          const pct = Math.max(0, Math.min(100, toSafeNumber(weight, 0) * 100))
          const relWidth = Math.max(4, Math.min(100, (weight / maxWeight) * 100))
          const opacity = idx === 0 ? 0.95 : idx === 1 ? 0.78 : Math.max(0.42, 0.72 - idx * 0.08)

          return (
            <div
              key={key}
              className="grid grid-cols-[minmax(120px,175px)_minmax(0,1fr)_48px] sm:grid-cols-[200px_minmax(0,1fr)_52px] items-center gap-2.5"
            >
              <div className="flex items-center gap-2 min-w-0">
                <span
                  className={`inline-flex items-center justify-center w-5 h-5 rounded font-mono text-[9.5px] font-semibold border shrink-0 ${
                    idx === 0
                      ? topBadgeClass
                      : 'bg-white/[0.03] border-white/10 text-zinc-500'
                  }`}
                >
                  {idx + 1}
                </span>
                <span
                  className={`text-xs truncate ${
                    idx === 0 ? 'text-zinc-100 font-medium' : 'text-zinc-300'
                  }`}
                  title={FEATURE_LABELS[key] || key}
                >
                  {FEATURE_LABELS[key] || key}
                </span>
              </div>

              <svg
                viewBox="0 0 240 16"
                preserveAspectRatio="none"
                className="w-full h-4 block overflow-visible"
                aria-hidden="true"
              >
                {/* Reference grid ticks */}
                {[60, 120, 180].map((tickX) => (
                  <line
                    key={tickX}
                    x1={tickX}
                    y1="1"
                    x2={tickX}
                    y2="15"
                    stroke="rgba(255,255,255,0.06)"
                    strokeDasharray="2 2"
                  />
                ))}
                <rect
                  x="0"
                  y="4"
                  width="240"
                  height="8"
                  rx="4"
                  fill="rgba(255,255,255,0.05)"
                />
                <rect
                  x="0"
                  y="4"
                  width={(relWidth / 100) * 240}
                  height="8"
                  rx="4"
                  fill={fillHex}
                  fillOpacity={opacity}
                  className="fi-bar-grow"
                  style={{ transitionDelay: `${idx * 45}ms` }}
                />
              </svg>

              <span
                className={`font-mono text-xs text-right tabular-nums ${
                  idx === 0 ? 'text-zinc-50 font-semibold' : 'text-zinc-300'
                }`}
              >
                {pct.toFixed(1)}%
              </span>
            </div>
          )
        })}
      </div>
    </div>
  )
}
