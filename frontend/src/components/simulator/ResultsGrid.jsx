import { useEffect, useMemo, useRef, useState } from 'react'
import { Bike, Car, Check, ChevronDown, TrainFront } from 'lucide-react'
import ScrollReveal from '../three/ScrollReveal'
import TradeOffStage3D from '../three/TradeOffStage3D'
import {
  MODE_ORDER,
  computeDssPenalty,
  parsePm25,
  safeNum,
} from '../three/tradeOffUtils'

function ModeIcon({ modeKey, className = 'w-4 h-4' }) {
  if (modeKey === 'krl') return <TrainFront className={className} />
  if (modeKey === 'motorcycle') return <Bike className={className} />
  return <Car className={className} />
}

export default function ResultsGrid({ results }) {
  const [pinnedMode, setPinnedMode] = useState(null)
  const [hoveredMode, setHoveredMode] = useState(null)
  const [hoverExpandedMode, setHoverExpandedMode] = useState(null)
  const hoverTimerRef = useRef(null)

  useEffect(() => {
    return () => {
      if (hoverTimerRef.current) clearTimeout(hoverTimerRef.current)
    }
  }, [])

  const orderedResults = useMemo(() => {
    if (!results || !Array.isArray(results) || results.length === 0) return []
    const map = new Map(results.map((item) => [item.key, item]))
    const ordered = MODE_ORDER.map((k) => map.get(k)).filter(Boolean)
    return ordered.length > 0 ? ordered : results
  }, [results])

  if (orderedResults.length === 0) return null

  const formatDuration = (totalMinutes) => {
    const rounded = Math.max(0, Math.round(safeNum(totalMinutes, 0)))
    if (rounded < 60) return `${rounded} menit`
    const hours = Math.floor(rounded / 60)
    const minutes = rounded % 60
    return minutes > 0 ? `${hours} jam ${minutes} mnt` : `${hours} jam`
  }

  const selectedOption = orderedResults.find((opt) => opt.is_selected) || orderedResults[0]
  const winnerOption = orderedResults.find((opt) => opt.recommended) || orderedResults[0]

  const maxCo2 = Math.max(...orderedResults.map((o) => safeNum(o.co2_grams, 0)), 1)
  const maxPm25 = Math.max(...orderedResults.map((o) => parsePm25(o.aqi_risk)), 1)

  const expandedMode = pinnedMode || hoverExpandedMode

  const handleRowMouseEnter = (key) => {
    setHoveredMode(key)
    if (pinnedMode) return
    if (hoverTimerRef.current) clearTimeout(hoverTimerRef.current)
    hoverTimerRef.current = setTimeout(() => {
      setHoverExpandedMode(key)
    }, 180)
  }

  const handleRowMouseLeave = () => {
    setHoveredMode(null)
    if (hoverTimerRef.current) {
      clearTimeout(hoverTimerRef.current)
      hoverTimerRef.current = null
    }
    if (!pinnedMode) {
      setHoverExpandedMode(null)
    }
  }

  const handleToggleRow = (key) => {
    if (hoverTimerRef.current) {
      clearTimeout(hoverTimerRef.current)
      hoverTimerRef.current = null
    }
    setHoverExpandedMode(null)
    setPinnedMode((prev) => (prev === key ? null : key))
  }

  const getLateTone = (prob) => {
    const p = safeNum(prob, 0)
    if (p < 0.25) {
      return {
        label: 'Rendah',
        badge: 'text-emerald-300 bg-emerald-500/10 border-emerald-500/25',
        bar: 'bg-emerald-500',
      }
    }
    if (p < 0.55) {
      return {
        label: 'Sedang',
        badge: 'text-amber-300 bg-amber-500/10 border-amber-500/25',
        bar: 'bg-amber-500',
      }
    }
    return {
      label: 'Tinggi',
      badge: 'text-amber-200 bg-amber-500/20 border-amber-400/40',
      bar: 'bg-amber-400',
    }
  }

  return (
    <ScrollReveal>
      <div className="rounded-xl bg-[#13161b] border border-white/10 overflow-hidden divide-y divide-white/10">
        {/* Unified Comparison Header */}
        <div className="px-4 py-4 sm:px-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h3 className="text-base sm:text-lg font-semibold text-zinc-50 tracking-tight">
              Perbandingan KRL, Sepeda Motor &amp; Mobil Pribadi
            </h3>
            <p className="text-xs text-zinc-400 mt-0.5">
              Klik atau arahkan kursor ke baris moda untuk melihat rincian emisi, kualitas udara, dan risiko terlambat.
            </p>
          </div>

          {winnerOption && (
            <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-lg bg-emerald-500/10 border border-emerald-500/30 text-xs text-emerald-300 self-start sm:self-center shrink-0">
              <Check className="w-3.5 h-3.5 text-emerald-400" />
              <span>
                Rekomendasi utama:{' '}
                <strong className="text-zinc-50 font-semibold">{winnerOption.mode}</strong>
              </span>
            </div>
          )}
        </div>

        {/* Unified Mode Comparison Rows (Progressive Disclosure) */}
        <div
          className="divide-y divide-white/10"
          onMouseLeave={handleRowMouseLeave}
        >
          {orderedResults.map((opt) => {
            const isWinner = Boolean(opt.recommended)
            const isSelected = Boolean(opt.is_selected)
            const isExpanded = expandedMode === opt.key
            const isHighlighted = hoveredMode === opt.key || isExpanded

            const durVal = safeNum(opt.duration_min, 0)
            const selectedDurVal = safeNum(selectedOption?.duration_min, 0)
            const pLateVal = safeNum(opt.p_late, 0)
            const co2Val = safeNum(opt.co2_grams, 0)
            const pm25Val = parsePm25(opt.aqi_risk)
            const penalty = computeDssPenalty(opt)
            const lateTone = getLateTone(pLateVal)

            const timeDiff = Math.round(durVal - selectedDurVal)
            const diffLabel =
              opt.key === selectedOption.key
                ? 'Pilihan Anda saat ini'
                : timeDiff > 0
                  ? `+${timeDiff} mnt lebih lama`
                  : timeDiff < 0
                    ? `${Math.abs(timeDiff)} mnt lebih cepat`
                    : 'Waktu tempuh setara'

            const co2Text =
              co2Val > 1000 ? `${(co2Val / 1000).toFixed(2)} kg` : `${Math.round(co2Val)} g`
            const co2Pct = Math.max(6, Math.min(100, (co2Val / maxCo2) * 100))
            const pm25Pct = Math.max(6, Math.min(100, (pm25Val / maxPm25) * 100))
            const latePct = Math.max(4, Math.min(100, pLateVal * 100))

            return (
              <div
                key={opt.key}
                onMouseEnter={() => handleRowMouseEnter(opt.key)}
                className={`relative transition-colors duration-200 ${
                  isWinner
                    ? 'border-l-2 border-l-emerald-500 bg-emerald-500/[0.035]'
                    : 'border-l-2 border-l-transparent'
                } ${isHighlighted && !isWinner ? 'bg-white/[0.02]' : ''}`}
              >
                {/* Surface Summary Row */}
                <button
                  type="button"
                  aria-expanded={isExpanded}
                  onClick={() => handleToggleRow(opt.key)}
                  className="w-full text-left px-4 py-4 sm:px-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 cursor-pointer focus:outline-none focus-visible:bg-white/[0.04]"
                >
                  <div className="flex items-center gap-3.5 min-w-0">
                    <div
                      className={`w-9 h-9 rounded-lg border flex items-center justify-center shrink-0 transition-transform duration-200 ${
                        isHighlighted ? 'scale-[1.05]' : ''
                      } ${
                        isWinner
                          ? 'bg-emerald-500/15 border-emerald-500/35 text-emerald-300'
                          : 'bg-white/[0.03] border-white/10 text-zinc-300'
                      }`}
                    >
                      <ModeIcon modeKey={opt.key} className="w-4 h-4" />
                    </div>

                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-sm sm:text-[15px] font-semibold text-zinc-50">
                          {opt.mode}
                        </span>
                        {isWinner && (
                          <span className="px-2 py-0.5 rounded-md bg-emerald-500/15 border border-emerald-500/30 text-emerald-300 text-[10px] font-medium">
                            Rekomendasi Utama
                          </span>
                        )}
                        {isSelected && (
                          <span className="px-2 py-0.5 rounded-md bg-white/[0.05] border border-white/10 text-zinc-300 text-[10px] font-medium">
                            Dipilih
                          </span>
                        )}
                      </div>
                      <p className="text-xs text-zinc-500 mt-0.5">{diffLabel}</p>
                    </div>
                  </div>

                  {/* Surface Core Numbers */}
                  <div className="flex items-center justify-between sm:justify-end gap-4 sm:gap-6 pl-12 sm:pl-0">
                    <div className="text-left sm:text-right">
                      <span className="block text-[10px] uppercase tracking-wider text-zinc-500">
                        Estimasi
                      </span>
                      <span className="text-base sm:text-lg font-semibold text-zinc-50 tabular-nums">
                        {formatDuration(durVal)}
                      </span>
                    </div>

                    <div className="text-left sm:text-right">
                      <span className="block text-[10px] uppercase tracking-wider text-zinc-500">
                        Risiko Telat
                      </span>
                      <span
                        className={`inline-flex items-center px-2 py-0.5 mt-0.5 rounded-md border text-xs font-medium tabular-nums ${lateTone.badge}`}
                      >
                        {Math.round(pLateVal * 100)}%
                      </span>
                    </div>

                    <div className="flex items-center gap-1 text-xs text-zinc-500 shrink-0">
                      <span className="hidden md:inline">
                        {isExpanded ? 'Tutup' : 'Detail'}
                      </span>
                      <ChevronDown
                        className={`w-4 h-4 transition-transform duration-300 ${
                          isExpanded ? 'rotate-180 text-emerald-400' : 'text-zinc-500'
                        }`}
                      />
                    </div>
                  </div>
                </button>

                {/* Progressive Disclosure Expanded Details (GPU grid-template-rows) */}
                <div className="disclosure-grid" data-open={isExpanded ? 'true' : 'false'}>
                  <div className="disclosure-inner">
                    <div className="px-4 pb-4 sm:px-5 sm:pb-5 pt-1">
                      <div className="rounded-lg bg-[#0e1013] border border-white/[0.08] overflow-hidden divide-y divide-white/[0.08]">
                        {/* 3 Detailed Metrics with Clean Proportional Bars */}
                        <div className="grid grid-cols-1 sm:grid-cols-3 divide-y sm:divide-y-0 sm:divide-x divide-white/[0.08]">
                          <div className="p-3.5 space-y-2">
                            <div className="flex items-center justify-between text-xs">
                              <span className="text-zinc-400">Risiko Terlambat</span>
                              <span className="font-medium text-zinc-100 tabular-nums">
                                {Math.round(pLateVal * 100)}% ({lateTone.label})
                              </span>
                            </div>
                            <div className="h-1.5 rounded-full bg-white/[0.06] overflow-hidden">
                              <div
                                className={`h-full rounded-full transition-all duration-500 ${lateTone.bar}`}
                                style={{ width: `${latePct}%` }}
                              />
                            </div>
                          </div>

                          <div className="p-3.5 space-y-2">
                            <div className="flex items-center justify-between text-xs">
                              <span className="text-zinc-400">Emisi Karbon (CO₂)</span>
                              <span className="font-medium text-zinc-100 tabular-nums">
                                {co2Text}
                              </span>
                            </div>
                            <div className="h-1.5 rounded-full bg-white/[0.06] overflow-hidden">
                              <div
                                className={`h-full rounded-full transition-all duration-500 ${
                                  co2Val === Math.min(...orderedResults.map((o) => safeNum(o.co2_grams, 0)))
                                    ? 'bg-emerald-500'
                                    : 'bg-zinc-500'
                                }`}
                                style={{ width: `${co2Pct}%` }}
                              />
                            </div>
                          </div>

                          <div className="p-3.5 space-y-2">
                            <div className="flex items-center justify-between text-xs">
                              <span className="text-zinc-400">Paparan PM2.5</span>
                              <span className="font-medium text-zinc-100 tabular-nums">
                                {pm25Val.toFixed(1)} µg/m³
                              </span>
                            </div>
                            <div className="h-1.5 rounded-full bg-white/[0.06] overflow-hidden">
                              <div
                                className={`h-full rounded-full transition-all duration-500 ${
                                  pm25Val === Math.min(...orderedResults.map((o) => parsePm25(o.aqi_risk)))
                                    ? 'bg-emerald-500'
                                    : 'bg-zinc-500'
                                }`}
                                style={{ width: `${pm25Pct}%` }}
                              />
                            </div>
                          </div>
                        </div>

                        {/* Contextual Explanation & Score */}
                        <div className="px-3.5 py-2.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs text-zinc-400">
                          <p className="leading-relaxed">
                            {opt.detail || opt.aqi_risk || 'Estimasi dihitung berdasarkan kondisi rute dan cuaca terkini.'}
                          </p>
                          <span className="text-[11px] text-zinc-500 tabular-nums whitespace-nowrap shrink-0">
                            Indeks penalti: <strong className="text-zinc-200">{penalty}</strong>
                          </span>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            )
          })}
        </div>

        {/* Clean Integrated Metric Visual Comparison Strip */}
        <TradeOffStage3D
          results={orderedResults}
          focusedMode={pinnedMode}
          hoveredMode={hoveredMode}
          onHoverMode={setHoveredMode}
          onSelectMode={handleToggleRow}
        />
      </div>
    </ScrollReveal>
  )
}
