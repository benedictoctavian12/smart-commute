import { useEffect, useState } from 'react'
import { Clock, CloudSun, Gauge, Lightbulb, Route } from 'lucide-react'
import { fetchMlStatus } from '../../api/commuteApi'
import ScrollReveal from '../three/ScrollReveal'
import TiltCard3D from '../three/TiltCard3D'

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
  const isMacet = String(summary.traffic_status || '').includes('Macet')

  return (
    <ScrollReveal className="space-y-4">
      {/* ML Engine Live Telemetry Indicator */}
      <TiltCard3D
        maxTilt={3}
        scaleOnHover={1.003}
        glowColor="rgba(52, 211, 153, 0.16)"
        className="flex flex-wrap items-center justify-between gap-2 px-4 py-2.5 rounded-2xl bg-slate-950/80 border border-slate-800/90 backdrop-blur-xl text-xs font-mono shadow-lg"
      >
        <div className="flex items-center gap-2 text-emerald-400" style={{ transform: 'translateZ(10px)' }}>
          <span className="relative flex h-2.5 w-2.5">
            <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75" />
            <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-emerald-400" />
          </span>
          <span className="font-semibold">
            ML Engine: Active{accuracyPct !== undefined ? ` • Acc: ${Number(accuracyPct).toFixed(1)}%` : ''}
          </span>
        </div>
        {mlTelemetry && (
          <div className="flex flex-wrap items-center gap-3 text-[11px] text-slate-300" style={{ transform: 'translateZ(12px)' }}>
            <span className="px-2 py-0.5 rounded-md bg-slate-900/90 border border-slate-800">
              Multiplier:{' '}
              <strong className="text-sky-400">{Number(mlTelemetry.congestion_multiplier).toFixed(2)}x</strong>
            </span>
            <span className="px-2 py-0.5 rounded-md bg-slate-900/90 border border-slate-800">
              HMM Delay Risk:{' '}
              <strong className="text-amber-400">{Math.round(Number(mlTelemetry.hidden_state_risk) * 100)}%</strong>
            </span>
          </div>
        )}
      </TiltCard3D>

      {/* 4 Glassmorphic 3D Depth Telemetry Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
        <TiltCard3D
          maxTilt={7}
          glowColor="rgba(56, 189, 248, 0.22)"
          className="p-4 rounded-2xl bg-slate-900/75 border border-slate-800/90 backdrop-blur-xl shadow-xl"
        >
          <div className="flex items-center justify-between text-[11px] uppercase tracking-wider text-slate-400 font-semibold" style={{ transform: 'translateZ(10px)' }}>
            <span>Jarak Rute (OSRM)</span>
            <Route className="w-4 h-4 text-sky-400" />
          </div>
          <p className="text-2xl font-black text-white mt-2 font-mono" style={{ transform: 'translateZ(22px)' }}>
            {summary.distance_km} <span className="text-sm font-normal text-slate-400">km</span>
          </p>
          <p className="text-[11px] text-sky-300/80 font-mono mt-1" style={{ transform: 'translateZ(10px)' }}>
            Spasial Koridor Terukur
          </p>
        </TiltCard3D>

        <TiltCard3D
          maxTilt={7}
          glowColor="rgba(129, 140, 248, 0.22)"
          className="p-4 rounded-2xl bg-slate-900/75 border border-slate-800/90 backdrop-blur-xl shadow-xl"
        >
          <div className="flex items-center justify-between text-[11px] uppercase tracking-wider text-slate-400 font-semibold" style={{ transform: 'translateZ(10px)' }}>
            <span>Keberangkatan</span>
            <Clock className="w-4 h-4 text-indigo-400" />
          </div>
          <p className="text-2xl font-black text-sky-300 mt-2 font-mono" style={{ transform: 'translateZ(22px)' }}>
            {summary.planned_departure}
          </p>
          <span className="inline-block text-[11px] text-slate-400 mt-1" style={{ transform: 'translateZ(10px)' }}>
            {summary.day_status}
          </span>
        </TiltCard3D>

        <TiltCard3D
          maxTilt={7}
          glowColor="rgba(251, 191, 36, 0.22)"
          className="p-4 rounded-2xl bg-slate-900/75 border border-slate-800/90 backdrop-blur-xl shadow-xl"
        >
          <div className="flex items-center justify-between text-[11px] uppercase tracking-wider text-slate-400 font-semibold" style={{ transform: 'translateZ(10px)' }}>
            <span>Cuaca Satelit Live</span>
            <CloudSun className="w-4 h-4 text-amber-400" />
          </div>
          <p className="text-lg font-extrabold text-amber-300 mt-2 leading-snug" style={{ transform: 'translateZ(22px)' }}>
            {summary.weather_live.condition}
          </p>
          <p className="text-xs font-mono text-slate-300 mt-1" style={{ transform: 'translateZ(10px)' }}>
            Suhu {summary.weather_live.temp}°C • Open-Meteo
          </p>
        </TiltCard3D>

        <TiltCard3D
          maxTilt={7}
          glowColor={isMacet ? 'rgba(251, 113, 133, 0.24)' : 'rgba(52, 211, 153, 0.24)'}
          className="p-4 rounded-2xl bg-slate-900/75 border border-slate-800/90 backdrop-blur-xl shadow-xl"
        >
          <div className="flex items-center justify-between text-[11px] uppercase tracking-wider text-slate-400 font-semibold" style={{ transform: 'translateZ(10px)' }}>
            <span>Kondisi Koridor</span>
            <Gauge className={`w-4 h-4 ${isMacet ? 'text-rose-400' : 'text-emerald-400'}`} />
          </div>
          <p
            className={`text-sm md:text-base font-extrabold mt-2 leading-snug ${
              isMacet ? 'text-rose-300' : 'text-emerald-300'
            }`}
            style={{ transform: 'translateZ(20px)' }}
          >
            {summary.traffic_factor_desc}
          </p>
          <span
            className={`inline-flex items-center gap-1.5 text-[10px] font-mono mt-1.5 ${
              isMacet ? 'text-rose-400' : 'text-emerald-400'
            }`}
            style={{ transform: 'translateZ(10px)' }}
          >
            <span className={`w-1.5 h-1.5 rounded-full animate-pulse ${isMacet ? 'bg-rose-400' : 'bg-emerald-400'}`} />
            {summary.traffic_status}
          </span>
        </TiltCard3D>
      </div>

      {/* Box Rekomendasi Cerdas (3D Depth Banner) */}
      {summary.optimal_window && (
        <TiltCard3D
          maxTilt={4}
          scaleOnHover={1.005}
          glowColor="rgba(56, 189, 248, 0.2)"
          className="bg-gradient-to-r from-sky-950/60 via-slate-900/90 to-slate-950/90 border border-sky-500/35 rounded-2xl p-4 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3 backdrop-blur-xl shadow-xl"
        >
          <div className="flex items-start gap-3" style={{ transform: 'translateZ(14px)' }}>
            <div className="p-2.5 rounded-xl bg-sky-500/15 border border-sky-400/35 text-sky-300 shrink-0">
              <Lightbulb className="w-5 h-5" />
            </div>
            <div>
              <h4 className="text-sm font-bold text-sky-200">Rekomendasi Waktu Keberangkatan Pintar</h4>
              <p className="text-xs text-slate-300 mt-0.5 leading-relaxed">{summary.optimal_window.advice}</p>
            </div>
          </div>
          {summary.optimal_window.saved_minutes > 0 && (
            <span
              className="px-3.5 py-1.5 bg-emerald-500/20 text-emerald-300 border border-emerald-400/40 rounded-xl text-xs font-bold font-mono whitespace-nowrap shadow-lg shadow-emerald-500/10"
              style={{ transform: 'translateZ(20px)' }}
            >
              Hemat ~{summary.optimal_window.saved_minutes} Menit
            </span>
          )}
        </TiltCard3D>
      )}
    </ScrollReveal>
  )
}
