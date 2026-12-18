import { useMemo, useState } from 'react'
import { Crown, RotateCcw, Sparkles } from 'lucide-react'
import {
  METRIC_CONFIG,
  MODE_META,
  MODE_ORDER,
  computeDssPenalty,
  formatDurationCompact,
  parsePm25,
  safeNum,
} from './tradeOffUtils'

function ModeIsometricSvg({ modeKey, isWinner }) {
  if (modeKey === 'krl') {
    return (
      <svg viewBox="0 0 88 48" className="w-20 h-11 drop-shadow-[0_6px_12px_rgba(52,211,153,0.3)]" aria-hidden="true">
        <ellipse cx="44" cy="42" rx="34" ry="4.5" fill={isWinner ? '#10b981' : '#334155'} fillOpacity="0.35" />
        <rect x="10" y="12" width="62" height="22" rx="6" fill="#0f172a" stroke="#34d399" strokeWidth="1.6" />
        <polygon points="72,14 82,22 82,32 72,34" fill="#1e293b" stroke="#34d399" strokeWidth="1.4" />
        <rect x="16" y="16" width="48" height="6" rx="2" fill="#7dd3fc" fillOpacity="0.9" />
        <rect x="10" y="25" width="62" height="4" fill="#34d399" />
        <line x1="28" y1="12" x2="36" y2="5" stroke="#94a3b8" strokeWidth="1.6" />
        <line x1="36" y1="5" x2="48" y2="5" stroke="#94a3b8" strokeWidth="1.6" />
      </svg>
    )
  }
  if (modeKey === 'motorcycle') {
    return (
      <svg viewBox="0 0 88 48" className="w-20 h-11 drop-shadow-[0_6px_12px_rgba(251,191,36,0.28)]" aria-hidden="true">
        <ellipse cx="44" cy="42" rx="30" ry="4.5" fill="#f59e0b" fillOpacity="0.25" />
        <circle cx="24" cy="31" r="9" fill="#0f172a" stroke="#fbbf24" strokeWidth="2.4" />
        <circle cx="64" cy="31" r="9" fill="#0f172a" stroke="#fbbf24" strokeWidth="2.4" />
        <path d="M24 31 L38 20 L55 20 L64 31" fill="none" stroke="#f59e0b" strokeWidth="3.5" strokeLinecap="round" strokeLinejoin="round" />
        <polygon points="48,14 60,18 56,24 44,21" fill="#1e293b" stroke="#fcd34d" strokeWidth="1.2" />
        <circle cx="62" cy="19" r="2.6" fill="#fef08a" />
      </svg>
    )
  }
  return (
    <svg viewBox="0 0 88 48" className="w-20 h-11 drop-shadow-[0_6px_12px_rgba(56,189,248,0.28)]" aria-hidden="true">
      <ellipse cx="44" cy="42" rx="34" ry="4.5" fill="#0ea5e9" fillOpacity="0.25" />
      <path d="M12 24 L24 14 L58 14 L72 24 L78 26 L78 34 L10 34 L10 26 Z" fill="#0f172a" stroke="#38bdf8" strokeWidth="1.6" />
      <polygon points="26,16 55,16 66,23 20,23" fill="#7dd3fc" fillOpacity="0.85" />
      <circle cx="24" cy="34" r="6" fill="#020617" stroke="#94a3b8" strokeWidth="2" />
      <circle cx="64" cy="34" r="6" fill="#020617" stroke="#94a3b8" strokeWidth="2" />
      <rect x="74" y="27" width="4" height="3" rx="1" fill="#e0f2fe" />
      <rect x="10" y="27" width="3" height="4" rx="1" fill="#fb7185" />
    </svg>
  )
}

export default function TradeOffStage3D({
  results,
  focusedMode,
  hoveredMode,
  onHoverMode,
  onSelectMode,
  onResetFocus,
}) {
  const [activeMetric, setActiveMetric] = useState('all')

  const orderedOptions = useMemo(() => {
    const byKey = new Map((results || []).map((item) => [item.key, item]))
    const sorted = MODE_ORDER.map((k) => byKey.get(k)).filter(Boolean)
    return sorted.length > 0 ? sorted : results || []
  }, [results])

  const scales = useMemo(() => {
    return {
      maxDur: Math.max(...orderedOptions.map((o) => safeNum(o.duration_min, 0)), 1),
      maxCo2: Math.max(...orderedOptions.map((o) => safeNum(o.co2_grams, 0)), 1),
      maxPm: Math.max(...orderedOptions.map((o) => parsePm25(o.aqi_risk)), 1),
    }
  }, [orderedOptions])

  const highlightKey = hoveredMode || focusedMode || null
  const activeKey =
    highlightKey ||
    orderedOptions.find((o) => o.recommended)?.key ||
    orderedOptions[0]?.key

  const inspectedOption = orderedOptions.find((o) => o.key === activeKey) || orderedOptions[0]
  if (!inspectedOption) return null

  const inspectedMeta = MODE_META[inspectedOption.key] || MODE_META.car
  const inspectedPm25 = parsePm25(inspectedOption.aqi_risk)
  const inspectedPenalty = computeDssPenalty(inspectedOption)

  return (
    <div className="relative rounded-3xl bg-slate-950/95 border border-slate-800/90 shadow-2xl overflow-hidden">
      {/* Top Control Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 border-b border-slate-800/80 bg-slate-950">
        <div className="flex items-center gap-2">
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-sky-500/10 border border-sky-500/30 text-sky-300 font-mono text-[11px] font-bold">
            <Sparkles className="w-3.5 h-3.5 text-sky-400" />
            2.5D TRADE-OFF STAGE (ZERO-VRAM)
          </span>
          <span className="hidden sm:inline text-xs text-slate-400">
            Hover untuk sorot • Klik kartu/panggung untuk fokus metrik
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          {[
            { key: 'all', label: 'Semua' },
            ...METRIC_CONFIG.map((m) => ({ key: m.key, label: m.short, color: m.color })),
          ].map((item) => {
            const active = activeMetric === item.key
            return (
              <button
                type="button"
                key={item.key}
                onClick={() => setActiveMetric(item.key)}
                className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-[11px] font-semibold transition cursor-pointer border ${
                  active
                    ? 'bg-sky-500/20 text-white border-sky-400/60'
                    : 'bg-slate-900 text-slate-400 border-slate-800 hover:text-slate-200'
                }`}
              >
                {item.color && (
                  <span className="w-2 h-2 rounded-full" style={{ backgroundColor: item.color }} />
                )}
                {item.label}
              </button>
            )
          })}

          {focusedMode && onResetFocus && (
            <button
              type="button"
              onClick={onResetFocus}
              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-mono bg-sky-500/15 text-sky-300 border border-sky-400/40 hover:bg-sky-500/25 transition cursor-pointer"
            >
              <RotateCcw className="w-3 h-3" />
              Reset Fokus
            </button>
          )}
        </div>
      </div>

      {/* Interactive 2.5D Pedestal Stage */}
      <div className="relative p-4 sm:p-6 overflow-hidden">
        {/* Subtle Isometric Perspective Floor Pattern */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 bottom-0 h-44 opacity-25"
          style={{
            backgroundImage:
              'linear-gradient(to right, rgba(56,189,248,0.2) 1px, transparent 1px), linear-gradient(to bottom, rgba(56,189,248,0.2) 1px, transparent 1px)',
            backgroundSize: '36px 36px',
            transform: 'perspective(540px) rotateX(60deg) scale(1.25)',
            transformOrigin: 'center bottom',
          }}
        />

        <div className="relative z-10 grid grid-cols-1 lg:grid-cols-3 gap-4">
          {orderedOptions.map((opt) => {
            const meta = MODE_META[opt.key] || MODE_META.car
            const isWinner = Boolean(opt.recommended)
            const isSelected = Boolean(opt.is_selected)
            const isFocused = focusedMode === opt.key
            const isHovered = hoveredMode === opt.key
            const isDimmed = Boolean(highlightKey && highlightKey !== opt.key)
            const pm25 = parsePm25(opt.aqi_risk)
            const penalty = computeDssPenalty(opt)

            const co2Grams = safeNum(opt.co2_grams, 0)
            const pLateVal = safeNum(opt.p_late, 0)
            const durMin = safeNum(opt.duration_min, 0)
            const pillars = [
              {
                key: 'duration',
                short: 'Waktu',
                color: '#38bdf8',
                pct: (durMin / scales.maxDur) * 100,
                display: formatDurationCompact(durMin),
              },
              {
                key: 'p_late',
                short: 'Telat',
                color: '#fb7185',
                pct: Math.min(100, pLateVal * 100),
                display: `${Math.round(pLateVal * 100)}%`,
              },
              {
                key: 'co2',
                short: 'CO₂',
                color: '#fbbf24',
                pct: (co2Grams / scales.maxCo2) * 100,
                display: co2Grams > 1000 ? `${(co2Grams / 1000).toFixed(1)}kg` : `${Math.round(co2Grams)}g`,
              },
              {
                key: 'pm25',
                short: 'PM2.5',
                color: '#a78bfa',
                pct: (pm25 / scales.maxPm) * 100,
                display: `${pm25.toFixed(1)}`,
              },
            ]

            return (
              <button
                type="button"
                key={opt.key}
                onMouseEnter={() => onHoverMode && onHoverMode(opt.key)}
                onMouseLeave={() => onHoverMode && onHoverMode(null)}
                onClick={() => onSelectMode && onSelectMode(opt.key)}
                className={`relative text-left rounded-2xl p-4 border transition-all duration-200 cursor-pointer flex flex-col justify-between ${
                  isDimmed ? 'opacity-55' : 'opacity-100'
                } ${
                  isFocused
                    ? 'scale-[1.01] ring-1 ring-sky-400/70 bg-slate-900 border-sky-400/80 shadow-xl shadow-sky-500/15'
                    : isHovered
                      ? '-translate-y-0.5 bg-slate-900/95 border-sky-400/50 shadow-lg shadow-sky-500/10'
                      : isWinner
                        ? 'bg-gradient-to-b from-emerald-950/55 via-slate-900/95 to-slate-950 border-emerald-400/50 shadow-lg shadow-emerald-500/10'
                        : 'bg-slate-900/85 border-slate-800 hover:border-slate-700'
                }`}
              >
                {/* Header: Badges + Mode Name */}
                <div className="flex items-start justify-between gap-2 mb-3">
                  <div>
                    <h4 className="text-sm font-extrabold text-white">{meta.short}</h4>
                    <p className="text-[11px] font-mono text-slate-400 mt-0.5">
                      Penalti DSS: <strong className={isWinner ? 'text-emerald-300' : 'text-slate-200'}>{penalty}</strong>
                    </p>
                  </div>
                  <div className="flex flex-col items-end gap-1 shrink-0">
                    {isWinner && (
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-emerald-500/20 border border-emerald-400/50 text-emerald-300 font-mono text-[10px] font-bold">
                        <Crown className="w-3 h-3 text-amber-300" /> DSS WINNER
                      </span>
                    )}
                    {isSelected && (
                      <span className="px-2 py-0.5 rounded-full bg-sky-500/15 border border-sky-400/40 text-sky-300 font-mono text-[10px] font-bold">
                        DIPILIH
                      </span>
                    )}
                  </div>
                </div>

                {/* 2.5D Vehicle Isometric Emblem Platform */}
                <div className="relative flex items-center justify-center py-2 mb-3 rounded-xl bg-slate-950/80 border border-slate-800/80">
                  <ModeIsometricSvg modeKey={opt.key} isWinner={isWinner} />
                </div>

                {/* 4 Elevated 2.5D Vertical Metric Columns */}
                <div className="grid grid-cols-4 gap-2 pt-1">
                  {pillars.map((bar) => {
                    const muted = activeMetric !== 'all' && activeMetric !== bar.key
                    const barHeightPct = Math.max(16, Math.min(100, bar.pct))
                    return (
                      <div
                        key={bar.key}
                        className={`flex flex-col items-center transition-opacity duration-200 ${
                          muted ? 'opacity-30' : 'opacity-100'
                        }`}
                      >
                        <span className="text-[10px] font-mono font-bold text-slate-200 mb-1 whitespace-nowrap">
                          {bar.display}
                        </span>
                        <div className="w-full h-24 rounded-lg bg-slate-950/90 border border-slate-800/90 p-1 flex items-end justify-center overflow-hidden">
                          <div
                            className="w-full rounded-md transition-all duration-500 relative"
                            style={{
                              height: `${barHeightPct}%`,
                              background: `linear-gradient(180deg, ${bar.color} 0%, ${bar.color}66 100%)`,
                              boxShadow: `0 0 14px ${bar.color}44`,
                            }}
                          >
                            <div
                              className="absolute inset-x-0 top-0 h-1 rounded-t-md"
                              style={{ backgroundColor: '#ffffff', opacity: 0.45 }}
                            />
                          </div>
                        </div>
                        <span className="text-[10px] font-mono text-slate-400 mt-1.5">
                          {bar.short}
                        </span>
                      </div>
                    )
                  })}
                </div>
              </button>
            )
          })}
        </div>
      </div>

      {/* Bottom Live Inspector HUD */}
      <div className="px-4 py-3 border-t border-slate-800/80 bg-slate-950 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2.5">
          <span className={`px-2.5 py-1 rounded-lg border text-xs font-bold ${inspectedMeta.badge}`}>
            {inspectedOption.mode}
          </span>
          {inspectedOption.recommended && (
            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-emerald-500/15 border border-emerald-400/40 text-emerald-300 text-[11px] font-bold">
              <Crown className="w-3.5 h-3.5" /> Penalti DSS Terendah ({inspectedPenalty})
            </span>
          )}
          {focusedMode === inspectedOption.key && (
            <span className="px-2 py-0.5 rounded-md bg-indigo-500/20 border border-indigo-400/40 text-indigo-200 font-mono text-[10px] font-semibold">
              FOKUS TERKUNCI
            </span>
          )}
          {inspectedOption.is_selected && (
            <span className="px-2 py-0.5 rounded-md bg-sky-500/15 border border-sky-400/35 text-sky-300 font-mono text-[10px] font-semibold">
              PILIHAN ANDA
            </span>
          )}
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-5 gap-2 sm:gap-3 text-xs font-mono">
          <div className={`px-2.5 py-1.5 rounded-xl bg-slate-900 border ${activeMetric === 'duration' ? 'border-sky-400' : 'border-slate-800'}`}>
            <span className="block text-[10px] text-slate-400">Waktu</span>
            <strong className="text-sky-300">{formatDurationCompact(inspectedOption.duration_min)}</strong>
          </div>
          <div className={`px-2.5 py-1.5 rounded-xl bg-slate-900 border ${activeMetric === 'p_late' ? 'border-rose-400' : 'border-slate-800'}`}>
            <span className="block text-[10px] text-slate-400">Risiko Telat</span>
            <strong className="text-rose-300">{Math.round(safeNum(inspectedOption.p_late, 0) * 100)}%</strong>
          </div>
          <div className={`px-2.5 py-1.5 rounded-xl bg-slate-900 border ${activeMetric === 'co2' ? 'border-amber-400' : 'border-slate-800'}`}>
            <span className="block text-[10px] text-slate-400">Emisi CO₂</span>
            <strong className="text-amber-300">
              {safeNum(inspectedOption.co2_grams, 0) > 1000
                ? `${(safeNum(inspectedOption.co2_grams, 0) / 1000).toFixed(2)} kg`
                : `${Math.round(safeNum(inspectedOption.co2_grams, 0))} g`}
            </strong>
          </div>
          <div className={`px-2.5 py-1.5 rounded-xl bg-slate-900 border ${activeMetric === 'pm25' ? 'border-violet-400' : 'border-slate-800'}`}>
            <span className="block text-[10px] text-slate-400">PM2.5</span>
            <strong className="text-violet-300">{inspectedPm25.toFixed(1)} µg/m³</strong>
          </div>
          <div className="px-2.5 py-1.5 rounded-xl bg-slate-900 border border-slate-800 col-span-2 sm:col-span-1">
            <span className="block text-[10px] text-slate-400">Skor Penalti</span>
            <strong className="text-emerald-300">{inspectedPenalty}</strong>
          </div>
        </div>
      </div>
    </div>
  )
}
