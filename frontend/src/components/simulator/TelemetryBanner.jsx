import { Clock, CloudSun, Gauge, Lightbulb, Route } from 'lucide-react'
import ScrollReveal from '../three/ScrollReveal'

export default function TelemetryBanner({ summary }) {
  if (!summary) return null

  const distanceKm = Number.isFinite(Number(summary.distance_km))
    ? Number(summary.distance_km)
    : 0
  const weatherCondition = summary.weather_live?.condition || 'Data cuaca standar'
  const weatherTemp = Number.isFinite(Number(summary.weather_live?.temp))
    ? Number(summary.weather_live.temp)
    : null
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
              <span>Jarak Rute</span>
              <Route className="w-3.5 h-3.5 text-zinc-500" />
            </div>
            <p className="text-xl sm:text-2xl font-semibold text-zinc-50 tabular-nums tracking-tight">
              {distanceKm}{' '}
              <span className="text-xs font-normal text-zinc-400">km</span>
            </p>
            <p className="text-[11px] text-zinc-500">Koridor perjalanan aktif</p>
          </div>

          {/* 2. Keberangkatan */}
          <div className="p-4 sm:px-5 space-y-1">
            <div className="flex items-center justify-between text-[11px] font-medium text-zinc-400">
              <span>Jadwal Berangkat</span>
              <Clock className="w-3.5 h-3.5 text-zinc-500" />
            </div>
            <p className="text-xl sm:text-2xl font-semibold text-zinc-50 tabular-nums tracking-tight">
              {summary.planned_departure || '--:--'}
            </p>
            <p className="text-[11px] text-zinc-500">
              {summary.day_status || 'Hari Kerja'}
            </p>
          </div>

          {/* 3. Cuaca */}
          <div className="p-4 sm:px-5 space-y-1">
            <div className="flex items-center justify-between text-[11px] font-medium text-zinc-400">
              <span>Cuaca Terkini</span>
              <CloudSun className="w-3.5 h-3.5 text-zinc-500" />
            </div>
            <p className="text-sm sm:text-base font-semibold leading-snug pt-0.5 text-zinc-100">
              {weatherCondition}
            </p>
            <p className="text-[11px] text-zinc-400 tabular-nums">
              Suhu {weatherTemp ?? 28}°C
            </p>
          </div>

          {/* 4. Kondisi Lalu Lintas */}
          <div className="p-4 sm:px-5 space-y-1">
            <div className="flex items-center justify-between text-[11px] font-medium text-zinc-400">
              <span>Kondisi Lalu Lintas</span>
              <Gauge
                className={`w-3.5 h-3.5 ${
                  isMacet ? 'text-amber-400' : 'text-emerald-400'
                }`}
              />
            </div>
            <p
              className={`text-sm sm:text-base font-semibold leading-snug pt-0.5 ${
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
              <span>{summary.traffic_status || 'Terpantau lancar'}</span>
            </div>
          </div>
        </div>

        {/* Integrated Departure Recommendation Bar */}
        {summary.optimal_window && (
          <div className="px-4 py-3.5 sm:px-5 bg-[#101318] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-start sm:items-center gap-3 min-w-0">
              <div className="p-1.5 rounded-lg bg-emerald-500/10 border border-emerald-500/25 text-emerald-400 shrink-0 mt-0.5 sm:mt-0">
                <Lightbulb className="w-4 h-4" />
              </div>
              <div className="min-w-0">
                <p className="text-xs font-semibold text-zinc-100">
                  Saran Waktu Berangkat
                </p>
                <p className="text-xs text-zinc-400 mt-0.5 leading-relaxed">
                  {summary.optimal_window.advice || '-'}
                </p>
              </div>
            </div>

            {savedMinutes > 0 && (
              <span className="self-start sm:self-center px-3 py-1 rounded-md bg-emerald-500/15 text-emerald-300 border border-emerald-500/30 text-xs font-medium tabular-nums whitespace-nowrap">
                Hemat ~{savedMinutes} menit
              </span>
            )}
          </div>
        )}
      </div>
    </ScrollReveal>
  )
}
