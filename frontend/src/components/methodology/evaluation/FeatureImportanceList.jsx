import { useEffect, useRef, useState } from 'react'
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

function prefersReducedMotion() {
  return (
    typeof window !== 'undefined' &&
    Boolean(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches)
  )
}

export default function FeatureImportanceList({ importances, barGradient = 'from-sky-500 to-emerald-400' }) {
  const containerRef = useRef(null)
  const [inView, setInView] = useState(() => prefersReducedMotion())

  useEffect(() => {
    if (inView) return undefined
    const el = containerRef.current
    if (!el || typeof IntersectionObserver === 'undefined') return undefined

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0]?.isIntersecting) {
          setInView(true)
          observer.disconnect()
        }
      },
      { threshold: 0.15 }
    )
    observer.observe(el)
    return () => observer.disconnect()
  }, [inView])

  const entries = importances
    ? Object.entries(importances)
        .map(([k, v]) => [k, toSafeNumber(v, 0)])
        .sort((a, b) => b[1] - a[1])
        .slice(0, 6)
    : []

  if (entries.length === 0) return null

  return (
    <div ref={containerRef} className="p-4 rounded-xl bg-slate-950/70 border border-slate-800/90 space-y-3">
      <div className="flex items-center justify-between">
        <h4 className="text-xs font-bold uppercase tracking-wider text-slate-300">
          Top Learned Feature Importances
        </h4>
        <span className="text-[11px] font-mono text-slate-500">Weight (%)</span>
      </div>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
        {entries.map(([key, weight], idx) => {
          const pct = Math.max(0, Math.min(100, toSafeNumber(weight, 0) * 100))
          const barWidth = inView ? Math.max(4, pct) : 0
          return (
            <div
              key={key}
              className="group p-2.5 rounded-xl bg-slate-900/60 hover:bg-slate-900 border border-slate-800/70 hover:border-sky-500/35 transition-all duration-200 hover:-translate-y-0.5 space-y-1.5"
            >
              <div className="flex items-center justify-between text-xs">
                <span className="text-slate-200 font-medium">{FEATURE_LABELS[key] || key}</span>
                <span className="font-mono text-sky-300 font-bold px-1.5 py-0.5 rounded bg-sky-500/10 border border-sky-500/20">
                  {pct.toFixed(1)}%
                </span>
              </div>
              <div className="relative w-full h-2.5 rounded-full bg-slate-950 overflow-hidden border border-slate-800/90 shadow-inner">
                <div
                  className={`h-full rounded-full bg-gradient-to-r ${barGradient} transition-all duration-700 ease-out shadow-[0_0_12px_rgba(56,189,248,0.45)]`}
                  style={{
                    width: `${barWidth}%`,
                    transitionDelay: `${idx * 65}ms`,
                  }}
                />
              </div>
            </div>
          )
        })}
      </div>
    </div>
  )
}
