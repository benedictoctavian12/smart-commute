import React, { Suspense, useMemo, useState } from 'react'
import { BarChart3, Bike, Car, Crown, RotateCw, TrainFront, Wind } from 'lucide-react'
import ScrollReveal from '../three/ScrollReveal'
import TiltCard3D from '../three/TiltCard3D'
import {
  MODE_META,
  MODE_ORDER,
  computeDssPenalty,
  formatDurationCompact,
  parsePm25,
} from '../three/tradeOffUtils'

const TradeOffStage3D = React.lazy(() => import('../three/TradeOffStage3D'))

function ModeBadgeIcon({ modeKey, className = 'w-6 h-6' }) {
  if (modeKey === 'krl') return <TrainFront className={className} />
  if (modeKey === 'motorcycle') return <Bike className={className} />
  return <Car className={className} />
}

export default function ResultsGrid({ results }) {
  const [lockedMode, setLockedMode] = useState(null)
  const [hoveredMode, setHoveredMode] = useState(null)
  const [flippedMap, setFlippedMap] = useState({})

  const orderedResults = useMemo(() => {
    if (!results || !Array.isArray(results) || results.length === 0) return []
    const map = new Map(results.map((item) => [item.key, item]))
    const ordered = MODE_ORDER.map((k) => map.get(k)).filter(Boolean)
    return ordered.length > 0 ? ordered : results
  }, [results])

  if (orderedResults.length === 0) return null

  const formatDuration = (totalMinutes) => {
    const rounded = Math.round(totalMinutes)
    if (rounded < 60) return `${rounded} menit`
    const hours = Math.floor(rounded / 60)
    const minutes = rounded % 60
    return minutes > 0 ? `${hours} jam ${minutes} mnt` : `${hours} jam`
  }

  const selectedOption = orderedResults.find((opt) => opt.is_selected) || orderedResults[0]
  const winnerOption = orderedResults.find((opt) => opt.recommended) || orderedResults[0]
  const activeFocused = hoveredMode || lockedMode || winnerOption?.key || selectedOption?.key
  const visualFocus = hoveredMode || lockedMode

  const maxDuration = Math.max(...orderedResults.map((o) => Number(o.duration_min) || 1), 1)
  const maxCo2 = Math.max(...orderedResults.map((o) => Number(o.co2_grams) || 1), 1)
  const maxPm25 = Math.max(...orderedResults.map((o) => parsePm25(o.aqi_risk) || 1), 1)

  const minDuration = Math.min(...orderedResults.map((o) => Number(o.duration_min) || 0))
  const minLate = Math.min(...orderedResults.map((o) => Number(o.p_late) || 0))
  const minCo2 = Math.min(...orderedResults.map((o) => Number(o.co2_grams) || 0))
  const minPm25 = Math.min(...orderedResults.map((o) => parsePm25(o.aqi_risk) || 0))

  const getLateBadge = (prob) => {
    if (prob < 0.2) return 'text-emerald-300 bg-emerald-500/15 border-emerald-400/30'
    if (prob < 0.5) return 'text-amber-300 bg-amber-500/15 border-amber-400/30'
    return 'text-rose-300 bg-rose-500/15 border-rose-400/30'
  }

  const toggleFlip = (key, e) => {
    e.stopPropagation()
    setFlippedMap((prev) => ({ ...prev, [key]: !prev[key] }))
  }

  return (
    <div className="w-full space-y-6 animate-in fade-in slide-in-from-bottom-4 duration-500">
      {/* Header Trade-Off & Pemenang DSS */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 px-1">
        <div>
          <span className="text-[11px] font-mono uppercase tracking-widest text-sky-400 font-bold">
            Analisis Multi-Kriteria &bull; Trade-Off 3D
          </span>
          <h2 className="text-xl sm:text-2xl font-extrabold text-white tracking-tight mt-0.5">
            Perbandingan KRL, Sepeda Motor &amp; Mobil Pribadi
          </h2>
        </div>

        {winnerOption && (
          <div className="inline-flex items-center gap-2 px-3.5 py-2 rounded-2xl bg-emerald-500/10 border border-emerald-400/35 text-xs text-emerald-300 shadow-lg shadow-emerald-500/10">
            <Crown className="w-4 h-4 text-amber-300 shrink-0" />
            <span>
              Rekomendasi DSS: <strong className="text-white">{winnerOption.mode}</strong>{' '}
              <span className="font-mono text-emerald-300/90">
                (Skor {computeDssPenalty(winnerOption)})
              </span>
            </span>
          </div>
        )}
      </div>

      {/* Panggung 3D Trade-Off Interaktif */}
      <Suspense
        fallback={
          <div className="h-[380px] rounded-3xl bg-slate-950/80 border border-slate-800 animate-pulse flex items-center justify-center text-xs font-mono text-slate-400">
            Memuat Panggung Trade-Off 3D...
          </div>
        }
      >
        <TradeOffStage3D
          results={orderedResults}
          focusedMode={lockedMode}
          hoveredMode={hoveredMode}
          onHoverMode={setHoveredMode}
          onSelectMode={(modeKey) => setLockedMode((prev) => (prev === modeKey ? null : modeKey))}
          onResetFocus={() => setLockedMode(null)}
        />
      </Suspense>

      {/* Layered 3D Trade-Off Comparison Bars */}
      <ScrollReveal>
        <TiltCard3D
          maxTilt={3}
          scaleOnHover={1.004}
          glowColor="rgba(56, 189, 248, 0.16)"
          className="p-5 rounded-3xl bg-slate-950/80 border border-slate-800/90 backdrop-blur-xl shadow-xl space-y-4"
        >
          <div className="flex flex-wrap items-center justify-between gap-2" style={{ transform: 'translateZ(12px)' }}>
            <div className="flex items-center gap-2">
              <BarChart3 className="w-4 h-4 text-sky-400" />
              <h3 className="text-xs sm:text-sm font-bold text-white uppercase tracking-wider">
                Matriks Perbandingan Trade-Off (Lebih Pendek = Lebih Baik)
              </h3>
            </div>
            <span className="text-[11px] font-mono text-slate-400">
              Hover baris untuk fokus kamera 3D
            </span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-3.5" style={{ transform: 'translateZ(16px)' }}>
            {[
              {
                title: 'Waktu Tempuh',
                barColor: 'from-sky-500 to-cyan-300',
                rows: orderedResults.map((opt) => ({
                  key: opt.key,
                  label: MODE_META[opt.key]?.short || opt.mode,
                  pct: (Number(opt.duration_min || 0) / maxDuration) * 100,
                  valueText: formatDurationCompact(opt.duration_min),
                  isBest: Number(opt.duration_min) === minDuration,
                })),
              },
              {
                title: 'Risiko Telat',
                barColor: 'from-rose-500 to-amber-300',
                rows: orderedResults.map((opt) => ({
                  key: opt.key,
                  label: MODE_META[opt.key]?.short || opt.mode,
                  pct: Math.min(100, Number(opt.p_late || 0) * 100),
                  valueText: `${Math.round(Number(opt.p_late || 0) * 100)}%`,
                  isBest: Number(opt.p_late) === minLate,
                })),
              },
              {
                title: 'Emisi CO₂',
                barColor: 'from-amber-500 to-yellow-300',
                rows: orderedResults.map((opt) => ({
                  key: opt.key,
                  label: MODE_META[opt.key]?.short || opt.mode,
                  pct: (Number(opt.co2_grams || 0) / maxCo2) * 100,
                  valueText:
                    opt.co2_grams > 1000
                      ? `${(opt.co2_grams / 1000).toFixed(1)} kg`
                      : `${Math.round(opt.co2_grams)} g`,
                  isBest: Number(opt.co2_grams) === minCo2,
                })),
              },
              {
                title: 'Paparan PM2.5',
                barColor: 'from-violet-500 to-fuchsia-300',
                rows: orderedResults.map((opt) => {
                  const pm = parsePm25(opt.aqi_risk)
                  return {
                    key: opt.key,
                    label: MODE_META[opt.key]?.short || opt.mode,
                    pct: (pm / maxPm25) * 100,
                    valueText: `${pm.toFixed(1)} µg/m³`,
                    isBest: pm === minPm25,
                  }
                }),
              },
            ].map((group) => (
              <div
                key={group.title}
                className="p-3.5 rounded-2xl bg-slate-900/75 border border-slate-800/80 space-y-2.5"
              >
                <p className="text-[11px] font-mono font-bold uppercase tracking-wider text-slate-300">
                  {group.title}
                </p>
                <div className="space-y-2">
                  {group.rows.map((row) => {
                    const isActive = activeFocused === row.key
                    return (
                      <div
                        key={row.key}
                        onMouseEnter={() => setHoveredMode(row.key)}
                        onMouseLeave={() => setHoveredMode(null)}
                        onClick={() => setLockedMode((prev) => (prev === row.key ? null : row.key))}
                        className={`p-1.5 rounded-lg transition cursor-pointer ${
                          isActive ? 'bg-slate-800/90 ring-1 ring-sky-400/40' : 'hover:bg-slate-800/40'
                        }`}
                      >
                        <div className="flex items-center justify-between text-[11px] font-mono mb-1">
                          <span className={row.isBest ? 'text-emerald-300 font-bold' : 'text-slate-300'}>
                            {row.label}
                          </span>
                          <span className={row.isBest ? 'text-emerald-300 font-bold' : 'text-slate-400'}>
                            {row.valueText}
                          </span>
                        </div>
                        <div className="h-1.5 rounded-full bg-slate-950 overflow-hidden">
                          <div
                            className={`h-full rounded-full bg-gradient-to-r ${group.barColor} transition-all duration-500`}
                            style={{ width: `${Math.max(8, Math.min(100, row.pct))}%` }}
                          />
                        </div>
                      </div>
                    )
                  })}
                </div>
              </div>
            ))}
          </div>
        </TiltCard3D>
      </ScrollReveal>

      {/* 3 Kartu Perbandingan Moda dengan 3D Tilt & Perspective Flip */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        {orderedResults.map((opt) => {
          const meta = MODE_META[opt.key] || MODE_META.car
          const isWinner = Boolean(opt.recommended)
          const isSelected = Boolean(opt.is_selected)
          const isFocused = activeFocused === opt.key
          const isDimmed = Boolean(visualFocus && visualFocus !== opt.key)
          const isFlipped = Boolean(flippedMap[opt.key])
          const pm25Val = parsePm25(opt.aqi_risk)
          const penalty = computeDssPenalty(opt)
          const lateTerm = (Number(opt.p_late || 0) * 0.65).toFixed(3)
          const co2Term = ((Number(opt.co2_grams || 0) / 1000) * 0.35).toFixed(3)

          const timeDiff = Math.round(opt.duration_min - selectedOption.duration_min)
          const diffLabel =
            opt.key === selectedOption.key
              ? 'Baseline Pilihan Anda'
              : timeDiff > 0
                ? `+${timeDiff} mnt lebih lama`
                : `${Math.abs(timeDiff)} mnt lebih cepat`

          return (
            <TiltCard3D
              key={opt.key}
              onClick={() => setLockedMode((prev) => (prev === opt.key ? null : opt.key))}
              onMouseEnter={() => setHoveredMode(opt.key)}
              onMouseLeave={() => setHoveredMode(null)}
              glowColor={isWinner ? 'rgba(16, 185, 129, 0.28)' : meta.glow}
              maxTilt={7}
              scaleOnHover={1.012}
              className={`cursor-pointer rounded-3xl transition-opacity duration-200 ${
                isDimmed ? 'opacity-70' : 'opacity-100'
              }`}
            >
              <div className="perspective-1200 w-full h-full min-h-[370px]">
                <div
                  className={`relative w-full h-full min-h-[370px] preserve-3d transition-transform duration-700 ${
                    isFlipped ? 'rotate-y-180' : ''
                  }`}
                >
                  {/* FRONT FACE */}
                  <div
                    className={`backface-hidden relative h-full rounded-3xl p-5 flex flex-col justify-between border backdrop-blur-xl shadow-2xl overflow-hidden ${
                      isWinner
                        ? 'bg-gradient-to-b from-emerald-950/60 via-slate-900/95 to-slate-950/95 border-emerald-400/55 shadow-emerald-500/15'
                        : isFocused || isSelected
                          ? 'bg-slate-900/90 border-sky-400/50 shadow-sky-500/10'
                          : 'bg-slate-900/75 border-slate-800/90'
                    }`}
                  >
                    {/* Subtle spotlight glow on winner */}
                    {isWinner && (
                      <div
                        aria-hidden="true"
                        className="pointer-events-none absolute -top-16 left-1/2 -translate-x-1/2 w-56 h-36 bg-emerald-400/18 blur-3xl rounded-full"
                      />
                    )}

                    <div className="relative z-10 space-y-4">
                      {/* Header Badges + Floating 3D Icon */}
                      <div className="flex items-start justify-between gap-2">
                        <div className="flex items-center gap-3">
                          <div
                            className={`p-3 rounded-2xl border shadow-lg transition-transform duration-300 ${meta.badge}`}
                            style={{ transform: 'translateZ(26px)' }}
                          >
                            <ModeBadgeIcon modeKey={opt.key} className="w-6 h-6" />
                          </div>
                          <div>
                            <h3 className="text-base font-extrabold text-white leading-snug">
                              {opt.mode}
                            </h3>
                            <p className="text-[11px] font-mono text-slate-400">{diffLabel}</p>
                          </div>
                        </div>

                        <div className="flex flex-col items-end gap-1">
                          {isWinner && (
                            <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-emerald-500/20 border border-emerald-400/50 text-emerald-300 font-mono text-[10px] font-bold animate-float-slow">
                              <Crown className="w-3 h-3 text-amber-300" /> WINNER
                            </span>
                          )}
                          {isSelected && (
                            <span className="px-2 py-0.5 rounded-full bg-sky-500/15 border border-sky-400/40 text-sky-300 font-mono text-[10px] font-bold">
                              DIPILIH
                            </span>
                          )}
                        </div>
                      </div>

                      {/* Primary Hero Metric: Duration */}
                      <div className="p-3.5 rounded-2xl bg-slate-950/80 border border-slate-800/90 flex items-center justify-between">
                        <div>
                          <p className="text-[10px] uppercase tracking-wider text-slate-400 font-bold">
                            Total Waktu Tempuh
                          </p>
                          <p className="text-2xl font-black text-white mt-0.5">
                            {formatDuration(opt.duration_min)}
                          </p>
                        </div>
                        <div className="text-right">
                          <p className="text-[10px] uppercase tracking-wider text-slate-400 font-bold">
                            Skor Penalti
                          </p>
                          <p className={`text-lg font-black font-mono ${isWinner ? 'text-emerald-300' : 'text-slate-200'}`}>
                            {penalty}
                          </p>
                        </div>
                      </div>

                      {/* Secondary Metrics Grid */}
                      <div className="grid grid-cols-3 gap-2">
                        <div className={`p-2.5 rounded-xl border ${getLateBadge(opt.p_late)}`}>
                          <p className="text-[10px] uppercase font-bold opacity-85">Telat</p>
                          <p className="text-base font-extrabold font-mono mt-0.5">
                            {Math.round(opt.p_late * 100)}%
                          </p>
                        </div>

                        <div className="p-2.5 rounded-xl border border-slate-800 bg-slate-950/75">
                          <p className="text-[10px] uppercase font-bold text-slate-400">CO₂</p>
                          <p className="text-sm font-extrabold text-amber-300 font-mono mt-1">
                            {opt.co2_grams > 1000
                              ? `${(opt.co2_grams / 1000).toFixed(1)}kg`
                              : `${Math.round(opt.co2_grams)}g`}
                          </p>
                        </div>

                        <div className="p-2.5 rounded-xl border border-slate-800 bg-slate-950/75">
                          <p className="text-[10px] uppercase font-bold text-slate-400 flex items-center gap-1">
                            <Wind className="w-3 h-3 text-violet-400" /> PM2.5
                          </p>
                          <p className="text-sm font-extrabold text-violet-300 font-mono mt-1">
                            {pm25Val.toFixed(1)}
                          </p>
                        </div>
                      </div>
                    </div>

                    {/* Footer Action */}
                    <div className="relative z-10 pt-3 mt-3 border-t border-slate-800/80 flex items-center justify-between gap-2">
                      <span className="text-[11px] text-slate-400 truncate max-w-[180px]">
                        {opt.aqi_risk}
                      </span>
                      <button
                        type="button"
                        onClick={(e) => toggleFlip(opt.key, e)}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-800/90 hover:bg-slate-700 text-slate-200 text-[11px] font-semibold border border-slate-700/80 transition cursor-pointer shrink-0"
                      >
                        <RotateCw className="w-3 h-3 text-sky-400" />
                        Detail 3D
                      </button>
                    </div>
                  </div>

                  {/* BACK FACE (3D Flip Detail Breakdown) */}
                  <div
                    className={`backface-hidden rotate-y-180 absolute inset-0 rounded-3xl p-5 flex flex-col justify-between border backdrop-blur-xl shadow-2xl overflow-hidden ${
                      isWinner
                        ? 'bg-slate-900/95 border-emerald-400/55'
                        : 'bg-slate-900/95 border-sky-400/45'
                    }`}
                  >
                    <div className="space-y-3.5">
                      <div className="flex items-center justify-between border-b border-slate-800 pb-3">
                        <div className="flex items-center gap-2">
                          <span className={`p-2 rounded-xl border ${meta.badge}`}>
                            <ModeBadgeIcon modeKey={opt.key} className="w-4 h-4" />
                          </span>
                          <div>
                            <h4 className="text-sm font-bold text-white">{opt.mode}</h4>
                            <p className="text-[10px] font-mono text-slate-400">DSS UTILITY BREAKDOWN</p>
                          </div>
                        </div>
                        {isWinner && (
                          <span className="px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300 border border-emerald-400/40 font-mono text-[10px] font-bold">
                            OPTIMAL
                          </span>
                        )}
                      </div>

                      <div className="p-3 rounded-xl bg-slate-950/80 border border-slate-800 text-xs text-slate-300 leading-relaxed">
                        {opt.detail}
                      </div>

                      <div className="p-3 rounded-xl bg-slate-950/80 border border-slate-800 space-y-1.5 font-mono text-[11px]">
                        <div className="flex justify-between text-slate-400">
                          <span>0.65 &times; P(Late)</span>
                          <span className="text-rose-300">{lateTerm}</span>
                        </div>
                        <div className="flex justify-between text-slate-400">
                          <span>0.35 &times; CO₂ (kg)</span>
                          <span className="text-amber-300">{co2Term}</span>
                        </div>
                        <div className="flex justify-between pt-1.5 border-t border-slate-800 text-white font-bold">
                          <span>Total Penalti DSS</span>
                          <span className="text-emerald-300">{penalty}</span>
                        </div>
                      </div>

                      <div className="p-2.5 rounded-xl bg-violet-500/10 border border-violet-500/25 text-[11px] text-violet-200">
                        <strong>Paparan Udara:</strong> {opt.aqi_risk}
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={(e) => toggleFlip(opt.key, e)}
                      className="w-full py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-white text-xs font-semibold border border-slate-700 transition flex items-center justify-center gap-1.5 cursor-pointer"
                    >
                      <RotateCw className="w-3.5 h-3.5 text-sky-400" />
                      Kembali ke Ringkasan
                    </button>
                  </div>
                </div>
              </div>
            </TiltCard3D>
          )
        })}
      </div>
    </div>
  )
}
