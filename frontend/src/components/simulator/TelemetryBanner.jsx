import { useEffect, useState } from 'react'
import { Clock, CloudSun, Gauge, Lightbulb, Route } from 'lucide-react'
import { fetchMlStatus } from '../../api/commuteApi'
import ScrollReveal from '../three/ScrollReveal'

export default function TelemetryBanner({ summary }) {
  const [mlStatus, setMlStatus] = useState(null)

  useEffect(() => {
    let isMounted = true
    fetchMlStatus()
      .then((data) => {
        if (isMounted) setMlStatus(data)
      })
      .catch(() => {})
    return () => {
      isMounted = false
    }
  }, [])

  if (!summary) return null

  const mlTelemetry = summary.ml_telemetry
  const accuracyPct =
    mlTelemetry?.model_accuracy_pct ??
    mlStatus?.accuracy_pct ??
    mlStatus?.accuracy_percentage
  const hasAccuracy = accuracyPct != null && Number.isFinite(Number(accuracyPct))
  const congestionMult = Number.isFinite(Number(mlTelemetry?.congestion_multiplier))
    ? Number(mlTelemetry.congestion_multiplier)
    : 1.0
  const hiddenStateRisk = Number.isFinite(Number(mlTelemetry?.hidden_state_risk))
    ? Number(mlTelemetry.hidden_state_risk)
    : 0
  const distanceKm = Number.isFinite(Number(summary.distance_km))
    ? Number(summary.distance_km)
    : 0
  const weatherCondition = summary.weather_live?.condition || 'Data Cuaca Standar'
  const weatherTemp = Number.isFinite(Number(summary.weather_live?.temp))
    ? Number(summary.weather_live.temp)
    : 28
  const savedMinutes = Number.isFinite(Number(summary.optimal_window?.saved_minutes))
    ? Math.max(0, Math.round(Number(summary.optimal_window.saved_minutes)))
    : 0
  const isMacet = String(summary.traffic_status || '').includes('Macet')

  return (
    <ScrollReveal className="space-y-4">
      {/* ML Engine Live Telemetry Indicator */}
      <div className="flex flex-wrap items-center justify-between gap-2 px-4 py-2.5 rounded-2xl bg-slate-950/90 border border-slate-800/90 hover:border-emerald-500/35 text-xs font-mono shadow-lg transition-all duration-200">
        <div className="flex items-center gap-2 text-emerald-400">
          <span className="relative flex h-2.5 w-2.5">
            <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75" />
            <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-emerald-400" />
          </span>
          <span className="font-semibold">
            ML Engine: Active{hasAccuracy ? ` • Acc: ${Number(accuracyPct).toFixed(1)}%` : ''}
          </span>
        </div>
        {mlTelemetry && (
          <div className="flex flex-wrap items-center gap-3 text-[11px] text-slate-300">
            <span className="px-2 py-0.5 rounded-md bg-slate-900/90 border border-slate-800">
              Multiplier:{' '}
              <strong className="text-sky-400">{congestionMult.toFixed(2)}x</strong>
            </span>
            <span className="px-2 py-0.5 rounded-md bg-slate-900/90 border border-slate-800">
              HMM Delay Risk:{' '}
              <strong className="text-amber-400">{Math.round(hiddenStateRisk * 100)}%</strong>
            </span>
          </div>
        )}
      </div>

      {/* 4 Clean Elevated Telemetry Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
        <div className="p-4 rounded-2xl bg-slate-900/90 border border-slate-800/90 hover:border-sky-500/40 hover:-translate-y-0.5 hover:shadow-lg hover:shadow-sky-500/10 shadow-md transition-all duration-200">
          <div className="flex items-center justify-between text-[11px] uppercase tracking-wider text-slate-400 font-semibold">
            <span>Jarak Rute (OSRM)</span>
            <Route className="w-4 h-4 text-sky-400" />
          </div>
          <p className="text-2xl font-black text-white mt-2 font-mono">
            {distanceKm} <span className="text-sm font-normal text-slate-400">km</span>
          </p>
          <p className="text-[11px] text-sky-300/80 font-mono mt-1">
            Spasial Koridor Terukur
          </p>
        </div>

        <div className="p-4 rounded-2xl bg-slate-900/90 border border-slate-800/90 hover:border-indigo-500/40 hover:-translate-y-0.5 hover:shadow-lg hover:shadow-indigo-500/10 shadow-md transition-all duration-200">
          <div className="flex items-center justify-between text-[11px] uppercase tracking-wider text-slate-400 font-semibold">
            <span>Keberangkatan</span>
            <Clock className="w-4 h-4 text-indigo-400" />
          </div>
          <p className="text-2xl font-black text-sky-300 mt-2 font-mono">
            {summary.planned_departure || '--:--'}
          </p>
          <span className="inline-block text-[11px] text-slate-400 mt-1">
            {summary.day_status || 'Hari Kerja'}
          </span>
        </div>

        <div className="p-4 rounded-2xl bg-slate-900/90 border border-slate-800/90 hover:border-amber-500/40 hover:-translate-y-0.5 hover:shadow-lg hover:shadow-amber-500/10 shadow-md transition-all duration-200">
          <div className="flex items-center justify-between text-[11px] uppercase tracking-wider text-slate-400 font-semibold">
            <span>Cuaca Satelit Live</span>
            <CloudSun className="w-4 h-4 text-amber-400" />
          </div>
          <p className="text-lg font-extrabold text-amber-300 mt-2 leading-snug">
            {weatherCondition}
          </p>
          <p className="text-xs font-mono text-slate-300 mt-1">
            Suhu {weatherTemp}°C • Open-Meteo
          </p>
        </div>

        <div
          className={`p-4 rounded-2xl bg-slate-900/90 border border-slate-800/90 hover:-translate-y-0.5 hover:shadow-lg shadow-md transition-all duration-200 ${
            isMacet
              ? 'hover:border-rose-500/45 hover:shadow-rose-500/10'
              : 'hover:border-emerald-500/45 hover:shadow-emerald-500/10'
          }`}
        >
          <div className="flex items-center justify-between text-[11px] uppercase tracking-wider text-slate-400 font-semibold">
            <span>Kondisi Koridor</span>
            <Gauge className={`w-4 h-4 ${isMacet ? 'text-rose-400' : 'text-emerald-400'}`} />
          </div>
          <p
            className={`text-sm md:text-base font-extrabold mt-2 leading-snug ${
              isMacet ? 'text-rose-300' : 'text-emerald-300'
            }`}
          >
            {summary.traffic_factor_desc || 'Normal'}
          </p>
          <span
            className={`inline-flex items-center gap-1.5 text-[10px] font-mono mt-1.5 ${
              isMacet ? 'text-rose-400' : 'text-emerald-400'
            }`}
          >
            <span className={`w-1.5 h-1.5 rounded-full animate-pulse ${isMacet ? 'bg-rose-400' : 'bg-emerald-400'}`} />
            {summary.traffic_status || 'Terpantau'}
          </span>
        </div>
      </div>

      {/* Box Rekomendasi Waktu Keberangkatan Pintar (Clean Subtle Hover) */}
      {summary.optimal_window && (
        <div className="bg-gradient-to-r from-sky-950/75 via-slate-900 to-slate-950 border border-sky-500/35 hover:border-sky-400/60 hover:-translate-y-0.5 hover:shadow-lg hover:shadow-sky-500/15 rounded-2xl p-4 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3 shadow-md transition-all duration-200">
          <div className="flex items-start gap-3">
            <div className="p-2.5 rounded-xl bg-sky-500/15 border border-sky-400/35 text-sky-300 shrink-0">
              <Lightbulb className="w-5 h-5" />
            </div>
            <div>
              <h4 className="text-sm font-bold text-sky-200">Rekomendasi Waktu Keberangkatan Pintar</h4>
              <p className="text-xs text-slate-300 mt-0.5 leading-relaxed">{summary.optimal_window.advice || '-'}</p>
            </div>
          </div>
          {savedMinutes > 0 && (
            <span className="px-3.5 py-1.5 bg-emerald-500/20 text-emerald-300 border border-emerald-400/40 rounded-xl text-xs font-bold font-mono whitespace-nowrap shadow-sm">
              Hemat ~{savedMinutes} Menit
            </span>
          )}
        </div>
      )}
    </ScrollReveal>
  )
}
