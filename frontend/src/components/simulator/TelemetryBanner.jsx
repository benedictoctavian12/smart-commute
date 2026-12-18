import { Clock, CloudSun, Gauge, Lightbulb, Route } from 'lucide-react'
import ScrollReveal from '../three/ScrollReveal'

export default function TelemetryBanner({
  summary,
  routesPreview = [],
  selectedRouteId = 0,
  departureTime = '07:30',
  dayType = 'weekday',
}) {
  const isPreview = !summary
  const activeRoute =
    routesPreview?.find((r) => r.id === selectedRouteId) || routesPreview?.[0] || null

  const distanceKm = isPreview
    ? Number.isFinite(Number(activeRoute?.distance_km))
      ? Number(activeRoute.distance_km)
      : null
    : Number.isFinite(Number(summary.distance_km))
      ? Number(summary.distance_km)
      : 0

  const weatherCondition = isPreview
    ? 'Menunggu analisis'
    : summary.weather_live?.condition || 'Data cuaca standar'
  const weatherTemp =
    !isPreview && Number.isFinite(Number(summary.weather_live?.temp))
      ? Number(summary.weather_live.temp)
      : null
  const savedMinutes =
    !isPreview && Number.isFinite(Number(summary.optimal_window?.saved_minutes))
      ? Math.max(0, Math.round(Number(summary.optimal_window.saved_minutes)))
      : 0
  const isMacet =
    !isPreview &&
    (String(summary.traffic_status || '').toLowerCase().includes('macet') ||
      String(summary.traffic_status || '').toLowerCase().includes('padat'))

  return (
    <ScrollReveal>
      <div
        className={`rounded-xl bg-[#13161b] border overflow-hidden divide-y divide-white/10 transition-colors duration-300 ${
          isPreview ? 'border-white/[0.08]' : 'border-white/10'
        }`}
      >
        {/* Unified Horizontal Metrics Strip */}
        <div className="grid grid-cols-2 lg:grid-cols-4 divide-y sm:divide-y-0 sm:divide-x divide-white/10">
          {/* 1. Jarak Rute */}
          <div className="p-4 sm:px-5 space-y-1">
            <div className="flex items-center justify-between text-[11px] font-medium text-zinc-400">
              <span>Jarak Rute</span>
              <Route className="w-3.5 h-3.5 text-zinc-500" />
            </div>
            <p className="text-xl sm:text-2xl font-semibold text-zinc-50 tabular-nums tracking-tight">
              {distanceKm !== null ? (
                <>
                  {distanceKm}{' '}
                  <span className="text-xs font-normal text-zinc-400">km</span>
                </>
              ) : (
                <span className="text-zinc-500">&mdash; km</span>
              )}
            </p>
            <p className="text-[11px] text-zinc-500">
              {isPreview ? 'Pratinjau koridor peta' : 'Koridor perjalanan aktif'}
            </p>
          </div>

          {/* 2. Keberangkatan */}
          <div className="p-4 sm:px-5 space-y-1">
            <div className="flex items-center justify-between text-[11px] font-medium text-zinc-400">
              <span>Jadwal Berangkat</span>
              <Clock className="w-3.5 h-3.5 text-zinc-500" />
            </div>
            <p className="text-xl sm:text-2xl font-semibold text-zinc-50 tabular-nums tracking-tight">
              {isPreview ? departureTime || '--:--' : summary.planned_departure || '--:--'}
            </p>
            <p className="text-[11px] text-zinc-500">
              {isPreview
                ? dayType === 'weekend'
                  ? 'Akhir Pekan'
                  : 'Hari Kerja'
                : summary.day_status || 'Hari Kerja'}
            </p>
          </div>

          {/* 3. Cuaca */}
          <div className="p-4 sm:px-5 space-y-1">
            <div className="flex items-center justify-between text-[11px] font-medium text-zinc-400">
              <span>Cuaca Terkini</span>
              <CloudSun className="w-3.5 h-3.5 text-zinc-500" />
            </div>
            <p
              className={`text-sm sm:text-base font-semibold leading-snug pt-0.5 ${
                isPreview ? 'text-zinc-400' : 'text-zinc-100'
              }`}
            >
              {weatherCondition}
            </p>
            <p className="text-[11px] text-zinc-400 tabular-nums">
              {isPreview
                ? 'Sinkronisasi Open-Meteo'
                : `Suhu ${weatherTemp ?? 28}°C`}
            </p>
          </div>

          {/* 4. Kondisi Lalu Lintas */}
          <div className="p-4 sm:px-5 space-y-1">
            <div className="flex items-center justify-between text-[11px] font-medium text-zinc-400">
              <span>Kondisi Lalu Lintas</span>
              <Gauge
                className={`w-3.5 h-3.5 ${
                  isPreview
                    ? 'text-zinc-500'
                    : isMacet
                      ? 'text-amber-400'
                      : 'text-emerald-400'
                }`}
              />
            </div>
            <p
              className={`text-sm sm:text-base font-semibold leading-snug pt-0.5 ${
                isPreview
                  ? 'text-zinc-400'
                  : isMacet
                    ? 'text-amber-300'
                    : 'text-emerald-300'
              }`}
            >
              {isPreview ? 'Siap dianalisis' : summary.traffic_factor_desc || 'Normal'}
            </p>
            <div className="inline-flex items-center gap-1.5 text-[11px] text-zinc-400">
              <span className="relative flex h-1.5 w-1.5 shrink-0">
                {!isPreview && (
                  <span
                    className={`animate-live-breath absolute inline-flex h-full w-full rounded-full ${
                      isMacet ? 'bg-amber-400' : 'bg-emerald-400'
                    }`}
                  />
                )}
                <span
                  className={`relative inline-flex rounded-full h-1.5 w-1.5 ${
                    isPreview
                      ? 'bg-zinc-600'
                      : isMacet
                        ? 'bg-amber-400'
                        : 'bg-emerald-400'
                  }`}
                />
              </span>
              <span>
                {isPreview
                  ? 'Estimasi Markov-HMM & RF'
                  : summary.traffic_status || 'Terpantau lancar'}
              </span>
            </div>
          </div>
        </div>

        {/* Integrated Departure Recommendation Bar (Preview or Live) */}
        {isPreview ? (
          <div className="px-4 py-3 sm:px-5 bg-[#101318] flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
            <div className="flex items-start sm:items-center gap-3 min-w-0">
              <div className="p-1.5 rounded-lg bg-white/[0.04] border border-white/10 text-zinc-400 shrink-0 mt-0.5 sm:mt-0">
                <Lightbulb className="w-4 h-4" />
              </div>
              <div className="min-w-0">
                <p className="text-xs font-medium text-zinc-200">
                  Saran Waktu Berangkat
                </p>
                <p className="text-xs text-zinc-500 mt-0.5 leading-relaxed">
                  Jendela berangkat paling efisien, kondisi cuaca, dan beban lalu lintas akan terisi otomatis saat Anda menekan Analisis Rute.
                </p>
              </div>
            </div>
            <span className="self-start sm:self-center px-2.5 py-1 rounded-md bg-white/[0.04] text-zinc-400 border border-white/10 text-[11px] font-medium whitespace-nowrap">
              Preview Telemetri
            </span>
          </div>
        ) : (
          summary.optimal_window && (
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
          )
        )}
      </div>
    </ScrollReveal>
  )
}
