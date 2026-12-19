import { Clock, CloudRain, CloudSun, Gauge, Lightbulb, Route } from 'lucide-react'
import ScrollReveal from '../three/ScrollReveal'
import { formatShortDateID } from '../../utils/dateUtils'

export default function TelemetryBanner({ summary, plannedDate }) {
  if (!summary) return null

  const weather = summary.weather_live || {}
  const distanceKm = Number.isFinite(Number(summary.distance_km))
    ? Number(summary.distance_km)
    : 0
  const weatherCondition = weather.condition || 'Berawan'
  const weatherTemp = Number.isFinite(Number(weather.temp))
    ? Math.round(Number(weather.temp))
    : 28
  const rainMm = Number.isFinite(Number(weather.rain_mm ?? weather.precipitation))
    ? Math.max(0, Number(weather.rain_mm ?? weather.precipitation))
    : 0
  const isRaining = Boolean(weather.is_raining || rainMm > 0.1)
  const isLongRange = Boolean(weather.forecast_mode === 'long_range' || weather.is_estimated)
  const isFallback = Boolean(weather.is_fallback)
  const forecastHour = weather.forecast_hour || null
  const resolvedDate = summary.planned_date || weather.forecast_date || plannedDate || null
  const shortDateWithWeekday = resolvedDate
    ? formatShortDateID(resolvedDate, { includeWeekday: true })
    : null
  const shortDateCompact = resolvedDate
    ? formatShortDateID(resolvedDate, { includeWeekday: false })
    : null

  const savedMinutes = Number.isFinite(Number(summary.optimal_window?.saved_minutes))
    ? Math.max(0, Math.round(Number(summary.optimal_window.saved_minutes)))
    : 0
  const isMacet =
    String(summary.traffic_status || '').toLowerCase().includes('macet') ||
    String(summary.traffic_status || '').toLowerCase().includes('padat')

  const weatherHeaderLabel = isLongRange
    ? 'Cuaca (>16 hari)'
    : shortDateCompact && forecastHour
      ? `Prakiraan ${shortDateCompact} · ${forecastHour}`
      : forecastHour
        ? `Cuaca ${forecastHour}`
        : 'Cuaca'

  return (
    <ScrollReveal variant="card-3d">
      <div className="rounded-xl bg-[#13161b]/95 border border-white/10 overflow-hidden divide-y divide-white/10">
        {/* Ringkasan Kondisi Rute */}
        <div className="grid grid-cols-2 lg:grid-cols-4 divide-y sm:divide-y-0 sm:divide-x divide-white/10">
          {/* 1. Jarak */}
          <div className="p-4 sm:px-5 space-y-1">
            <div className="flex items-center justify-between text-[11px] font-medium text-zinc-400">
              <span>Jarak</span>
              <Route className="w-3.5 h-3.5 text-zinc-500" />
            </div>
            <p className="font-mono text-xl sm:text-2xl font-semibold text-zinc-50 tabular-nums tracking-tight">
              {distanceKm}{' '}
              <span className="text-xs font-normal text-zinc-400">km</span>
            </p>
            <p className="text-[11px] text-zinc-500">Koridor rute</p>
          </div>

          {/* 2. Tanggal & Jam Berangkat */}
          <div className="p-4 sm:px-5 space-y-1 min-w-0">
            <div className="flex items-center justify-between text-[11px] font-medium text-zinc-400">
              <span>Berangkat</span>
              <Clock className="w-3.5 h-3.5 text-zinc-500" />
            </div>
            <p className="font-mono text-xl sm:text-2xl font-semibold text-zinc-50 tabular-nums tracking-tight">
              {summary.planned_departure || '--:--'}
            </p>
            <p className="font-mono text-[11px] text-zinc-400 truncate tabular-nums">
              {shortDateWithWeekday
                ? `${shortDateWithWeekday}`
                : summary.day_status || 'Hari Kerja'}
            </p>
          </div>

          {/* 3. Cuaca Singkat / Status Prakiraan */}
          <div className="p-4 sm:px-5 space-y-1 min-w-0">
            <div className="flex items-center justify-between gap-1 text-[11px] font-medium text-zinc-400">
              <span className="truncate font-mono text-[10.5px]" title={weatherHeaderLabel}>
                {weatherHeaderLabel}
              </span>
              {isRaining ? (
                <CloudRain className="w-3.5 h-3.5 text-amber-400 shrink-0" />
              ) : (
                <CloudSun
                  className={`w-3.5 h-3.5 shrink-0 ${
                    isLongRange ? 'text-amber-400' : 'text-emerald-400'
                  }`}
                />
              )}
            </div>
            <p
              className={`text-sm sm:text-[15px] font-semibold leading-snug pt-0.5 truncate ${
                isLongRange || isFallback
                  ? 'text-amber-300'
                  : isRaining
                    ? 'text-amber-200'
                    : 'text-zinc-100'
              }`}
              title={weather.forecast_note || weatherCondition}
            >
              {isLongRange ? 'Estimasi >16 hari' : weatherCondition}
            </p>
            <p className="font-mono text-[11px] text-zinc-400 tabular-nums truncate">
              {isLongRange
                ? 'Kondisi normal · di luar forecast'
                : `${weatherTemp}°C${
                    rainMm > 0
                      ? ` • ${rainMm.toFixed(1)} mm`
                      : isFallback
                        ? ' • Estimasi'
                        : ' • Kering'
                  }`}
            </p>
          </div>

          {/* 4. Arus Jalan */}
          <div className="p-4 sm:px-5 space-y-1 min-w-0">
            <div className="flex items-center justify-between text-[11px] font-medium text-zinc-400">
              <span>Lalu Lintas</span>
              <Gauge
                className={`w-3.5 h-3.5 ${
                  isMacet ? 'text-amber-400' : 'text-emerald-400'
                }`}
              />
            </div>
            <p
              className={`text-sm sm:text-[15px] font-semibold leading-snug pt-0.5 truncate ${
                isMacet ? 'text-amber-300' : 'text-emerald-300'
              }`}
            >
              {summary.traffic_status || 'Lancar'}
            </p>
            <p className="text-[11px] text-zinc-500 truncate">
              {summary.day_status || summary.traffic_factor_desc || 'Arus normal'}
            </p>
          </div>
        </div>

        {/* Catatan Singkat Long-Range Forecast bila >16 hari */}
        {isLongRange && weather.forecast_note && (
          <div className="px-4 py-2 sm:px-5 bg-amber-500/[0.06] text-[11px] text-amber-200/90">
            {weather.forecast_note}
          </div>
        )}

        {/* Saran Jam Berangkat Ringkas */}
        {summary.optimal_window && (
          <div className="px-4 py-3 sm:px-5 bg-[#101318] flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="p-1.5 rounded-lg bg-emerald-500/10 border border-emerald-500/25 text-emerald-400 shrink-0">
                <Lightbulb className="w-3.5 h-3.5" />
              </div>
              <p className="text-xs text-zinc-300 leading-snug">
                {summary.optimal_window.advice || 'Jam berangkat sudah cukup ideal.'}
              </p>
            </div>

            {savedMinutes > 0 && (
              <span className="self-start sm:self-center px-2.5 py-1 rounded-md bg-emerald-500/15 text-emerald-300 border border-emerald-500/30 font-mono text-[11px] font-semibold tabular-nums whitespace-nowrap">
                Hemat {savedMinutes} mnt
              </span>
            )}
          </div>
        )}
      </div>
    </ScrollReveal>
  )
}
