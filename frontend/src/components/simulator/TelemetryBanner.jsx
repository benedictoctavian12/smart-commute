import { Clock, CloudRain, CloudSun, Gauge, Lightbulb, Route } from 'lucide-react'
import ScrollReveal from '../three/ScrollReveal'

export default function TelemetryBanner({ summary }) {
  if (!summary) return null

  const weather = summary.weather_live || {}
  const distanceKm = Number.isFinite(Number(summary.distance_km))
    ? Number(summary.distance_km)
    : 0
  const weatherCondition = weather.condition || 'Berawan Sebagian'
  const weatherTemp = Number.isFinite(Number(weather.temp))
    ? Number(weather.temp)
    : null
  const rainMm = Number.isFinite(Number(weather.rain_mm ?? weather.precipitation))
    ? Math.max(0, Number(weather.rain_mm ?? weather.precipitation))
    : 0
  const isRaining = Boolean(weather.is_raining || rainMm > 0.1)
  const isFallback = Boolean(weather.is_fallback)
  const forecastHour = weather.forecast_hour || null
  const savedMinutes = Number.isFinite(Number(summary.optimal_window?.saved_minutes))
    ? Math.max(0, Math.round(Number(summary.optimal_window.saved_minutes)))
    : 0
  const isMacet =
    String(summary.traffic_status || '').toLowerCase().includes('macet') ||
    String(summary.traffic_status || '').toLowerCase().includes('padat')

  return (
    <ScrollReveal>
      <div className="rounded-xl bg-[#13161b] border border-white/10 overflow-hidden divide-y divide-white/10">
        {/* Unified Horizontal Metrics Strip */}
        <div className="grid grid-cols-2 lg:grid-cols-4 divide-y sm:divide-y-0 sm:divide-x divide-white/10">
          {/* 1. Jarak Rute */}
          <div className="p-4 sm:px-5 space-y-1">
            <div className="flex items-center justify-between text-[11px] font-medium text-zinc-400">
              <span>Jarak</span>
              <Route className="w-3.5 h-3.5 text-zinc-500" />
            </div>
            <p className="font-mono text-xl sm:text-2xl font-semibold text-zinc-50 tabular-nums tracking-tight">
              {distanceKm}{' '}
              <span className="text-xs font-normal text-zinc-400">km</span>
            </p>
            <p className="text-[11px] text-zinc-500">Koridor aktif</p>
          </div>

          {/* 2. Keberangkatan */}
          <div className="p-4 sm:px-5 space-y-1">
            <div className="flex items-center justify-between text-[11px] font-medium text-zinc-400">
              <span>Berangkat</span>
              <Clock className="w-3.5 h-3.5 text-zinc-500" />
            </div>
            <p className="font-mono text-xl sm:text-2xl font-semibold text-zinc-50 tabular-nums tracking-tight">
              {summary.planned_departure || '--:--'}
            </p>
            <p className="text-[11px] text-zinc-500 truncate">
              {summary.day_status || 'Hari Kerja'}
            </p>
          </div>

          {/* 3. Cuaca Dinamis Per Jam (WMO + rain_mm) */}
          <div className="p-4 sm:px-5 space-y-1">
            <div className="flex items-center justify-between gap-1 text-[11px] font-medium text-zinc-400">
              <span className="truncate">
                {forecastHour ? `Cuaca ${forecastHour}` : 'Cuaca'}
              </span>
              {isRaining ? (
                <CloudRain className="w-3.5 h-3.5 text-amber-400 shrink-0" />
              ) : (
                <CloudSun className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
              )}
            </div>
            <p
              className={`text-sm sm:text-[15px] font-semibold leading-snug pt-0.5 ${
                isFallback
                  ? 'text-amber-300'
                  : isRaining
                    ? 'text-amber-200'
                    : 'text-zinc-100'
              }`}
            >
              {weatherCondition}
            </p>
            <p className="font-mono text-[11px] text-zinc-400 tabular-nums">
              {weatherTemp ?? 28}°C
              {rainMm > 0 ? ` • ${rainMm.toFixed(1)} mm` : isFallback ? ' • Offline' : ' • 0.0 mm'}
            </p>
          </div>

          {/* 4. Kondisi Lalu Lintas */}
          <div className="p-4 sm:px-5 space-y-1">
            <div className="flex items-center justify-between text-[11px] font-medium text-zinc-400">
              <span>Lalu Lintas</span>
              <Gauge
                className={`w-3.5 h-3.5 ${
                  isMacet ? 'text-amber-400' : 'text-emerald-400'
                }`}
              />
            </div>
            <p
              className={`text-sm sm:text-[15px] font-semibold leading-snug pt-0.5 ${
                isMacet ? 'text-amber-300' : 'text-emerald-300'
              }`}
            >
              {summary.traffic_factor_desc || 'Normal'}
            </p>
            <div className="inline-flex items-center gap-1.5 text-[11px] text-zinc-400">
              <span className="relative flex h-1.5 w-1.5 shrink-0">
                <span
                  className={`animate-live-breath absolute inline-flex h-full w-full rounded-full ${
                    isMacet ? 'bg-amber-400' : 'bg-emerald-400'
                  }`}
                />
                <span
                  className={`relative inline-flex rounded-full h-1.5 w-1.5 ${
                    isMacet ? 'bg-amber-400' : 'bg-emerald-400'
                  }`}
                />
              </span>
              <span>{summary.traffic_status || 'Lancar'}</span>
            </div>
          </div>
        </div>

        {/* Compact Departure Advice Strip */}
        {summary.optimal_window && (
          <div className="px-4 py-3 sm:px-5 bg-[#101318] flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="p-1.5 rounded-lg bg-emerald-500/10 border border-emerald-500/25 text-emerald-400 shrink-0">
                <Lightbulb className="w-3.5 h-3.5" />
              </div>
              <p className="text-xs text-zinc-300 leading-snug">
                {summary.optimal_window.advice || '-'}
              </p>
            </div>

            {savedMinutes > 0 && (
              <span className="self-start sm:self-center px-2.5 py-1 rounded-md bg-emerald-500/15 text-emerald-300 border border-emerald-500/30 font-mono text-[11px] font-medium tabular-nums whitespace-nowrap">
                Hemat ~{savedMinutes} mnt
              </span>
            )}
          </div>
        )}
      </div>
    </ScrollReveal>
  )
}
