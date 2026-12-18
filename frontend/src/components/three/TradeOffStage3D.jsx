import { useMemo, useState } from 'react'
import {
  METRIC_CONFIG,
  MODE_META,
  MODE_ORDER,
  formatDurationCompact,
  parsePm25,
  safeNum,
} from './tradeOffUtils'

export default function TradeOffStage3D({
  results,
  focusedMode,
  hoveredMode,
  onHoverMode,
  onSelectMode,
}) {
  const [activeMetric, setActiveMetric] = useState('duration')

  const orderedOptions = useMemo(() => {
    const byKey = new Map((results || []).map((item) => [item.key, item]))
    const sorted = MODE_ORDER.map((k) => byKey.get(k)).filter(Boolean)
    return sorted.length > 0 ? sorted : results || []
  }, [results])

  const activeMetricIdx = Math.max(
    0,
    METRIC_CONFIG.findIndex((m) => m.key === activeMetric)
  )

  const metricRows = useMemo(() => {
    if (orderedOptions.length === 0) return []

    const values = orderedOptions.map((opt) => {
      if (activeMetric === 'duration') return safeNum(opt.duration_min, 0)
      if (activeMetric === 'p_late') return safeNum(opt.p_late, 0) * 100
      if (activeMetric === 'co2') return safeNum(opt.co2_grams, 0)
      return parsePm25(opt.aqi_risk)
    })

    const maxVal = Math.max(...values, 1)
    const minVal = Math.min(...values)

    return orderedOptions.map((opt, idx) => {
      const val = values[idx]
      let display
      if (activeMetric === 'duration') {
        display = formatDurationCompact(val)
      } else if (activeMetric === 'p_late') {
        display = `${Math.round(val)}%`
      } else if (activeMetric === 'co2') {
        display = val > 1000 ? `${(val / 1000).toFixed(2)} kg` : `${Math.round(val)} g`
      } else {
        display = `${val.toFixed(1)} µg/m³`
      }

      const pct = activeMetric === 'p_late' ? Math.min(100, val) : (val / maxVal) * 100

      return {
        key: opt.key,
        label: MODE_META[opt.key]?.short || opt.mode || opt.key,
        isWinner: Boolean(opt.recommended),
        isBestMetric: val === minVal,
        pct: Math.max(6, Math.min(100, pct)),
        display,
      }
    })
  }, [orderedOptions, activeMetric])

  if (metricRows.length === 0) return null

  const activeMeta = METRIC_CONFIG[activeMetricIdx] || METRIC_CONFIG[0]

  return (
    <div className="px-4 py-4 sm:px-5 bg-[#101318] space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <p className="text-xs font-medium text-zinc-200">
            Perbandingan Visual Metrik
          </p>
          <p className="text-[11px] text-zinc-500">
            Bar lebih pendek menandakan performa lebih baik pada kriteria {activeMeta.label.toLowerCase()}.
          </p>
        </div>

        {/* Sliding Active Pill Switcher */}
        <div
          role="tablist"
          aria-label="Pilih metrik perbandingan"
          className="relative grid grid-cols-4 p-0.5 rounded-lg bg-[#0e1013] border border-white/10 w-full sm:w-[340px]"
        >
          <div
            aria-hidden="true"
            className="pointer-events-none absolute top-0.5 bottom-0.5 left-0.5 w-[calc((100%-4px)/4)] rounded-md bg-white/[0.08] border border-white/10 transition-transform duration-300 ease-out"
            style={{ transform: `translateX(${activeMetricIdx * 100}%)` }}
          />
          {METRIC_CONFIG.map((metric) => {
            const isActive = activeMetric === metric.key
            return (
              <button
                key={metric.key}
                type="button"
                role="tab"
                aria-selected={isActive}
                onClick={() => setActiveMetric(metric.key)}
                className={`relative z-10 py-1.5 text-[11px] font-medium text-center transition-colors cursor-pointer ${
                  isActive ? 'text-zinc-100' : 'text-zinc-500 hover:text-zinc-300'
                }`}
              >
                {metric.short}
              </button>
            )
          })}
        </div>
      </div>

      {/* Clean Minimalist Horizontal Bars */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
        {metricRows.map((row) => {
          const isHighlighted = hoveredMode === row.key || focusedMode === row.key
          const barClass = row.isBestMetric
            ? 'bg-emerald-500'
            : activeMetric === 'p_late' && row.pct >= 45
              ? 'bg-amber-500/80'
              : 'bg-zinc-500/75'

          return (
            <button
              key={row.key}
              type="button"
              onMouseEnter={() => onHoverMode && onHoverMode(row.key)}
              onMouseLeave={() => onHoverMode && onHoverMode(null)}
              onClick={() => onSelectMode && onSelectMode(row.key)}
              className={`focus-lift text-left px-3.5 py-2.5 rounded-lg border transition-colors cursor-pointer ${
                isHighlighted
                  ? 'bg-white/[0.05] border-white/20'
                  : 'bg-[#13161b] border-white/[0.07] hover:border-white/15'
              }`}
            >
              <div className="flex items-center justify-between text-xs mb-2">
                <span className={row.isBestMetric ? 'text-zinc-100 font-medium' : 'text-zinc-400'}>
                  {row.label}
                </span>
                <span
                  className={`tabular-nums font-medium ${
                    row.isBestMetric ? 'text-emerald-400' : 'text-zinc-300'
                  }`}
                >
                  {row.display}
                </span>
              </div>
              <div className="h-1.5 w-full rounded-full bg-white/[0.06] overflow-hidden">
                <div
                  className={`h-full rounded-full transition-all duration-500 ease-out ${barClass}`}
                  style={{ width: `${row.pct}%` }}
                />
              </div>
            </button>
          )
        })}
      </div>
    </div>
  )
}
