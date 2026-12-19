import { useId, useState } from 'react'
import { useReplayInView } from '../../three/useReplayInView'
import { formatFixedMetric, formatSafeInt, toSafeNumber } from './formatters'

export function RadialMetricGauge({
  valuePct = 0,
  displayValue,
  label,
  subLabel,
  tone = 'emerald',
  size = 90,
}) {
  const { ref, inView } = useReplayInView({ threshold: 0.15 })
  const clamped = Math.max(0, Math.min(100, toSafeNumber(valuePct, 0)))
  const radius = 36
  const circumference = 2 * Math.PI * radius
  const dashOffset = inView ? circumference * (1 - clamped / 100) : circumference
  const strokeColor = tone === 'amber' ? '#f59e0b' : '#10b981'
  const glowColor = tone === 'amber' ? 'rgba(245,158,11,0.2)' : 'rgba(16,185,129,0.2)'
  const textTone = tone === 'amber' ? 'text-amber-300' : 'text-emerald-300'

  return (
    <div ref={ref} className="flex flex-col items-center gap-1.5 shrink-0">
      <div
        className="relative flex items-center justify-center"
        style={{ width: size, height: size }}
      >
        <svg viewBox="0 0 100 100" className="w-full h-auto -rotate-90" aria-hidden="true">
          <circle
            cx="50"
            cy="50"
            r="44"
            fill="none"
            stroke="rgba(255,255,255,0.08)"
            strokeWidth="1"
            strokeDasharray="2 4"
          />
          <circle
            cx="50"
            cy="50"
            r={radius}
            fill="none"
            stroke="rgba(255,255,255,0.07)"
            strokeWidth="6.5"
          />
          <circle
            cx="50"
            cy="50"
            r={radius}
            fill="none"
            stroke={glowColor}
            strokeWidth="10.5"
            strokeLinecap="round"
            strokeDasharray={circumference}
            strokeDashoffset={dashOffset}
            className="chart-gauge-replay"
          />
          <circle
            cx="50"
            cy="50"
            r={radius}
            fill="none"
            stroke={strokeColor}
            strokeWidth="6"
            strokeLinecap="round"
            strokeDasharray={circumference}
            strokeDashoffset={dashOffset}
            className="chart-gauge-replay"
          />
        </svg>

        <div className="absolute inset-0 flex flex-col items-center justify-center text-center px-1">
          <span className="font-mono text-sm font-semibold text-zinc-50 tabular-nums leading-none">
            {displayValue}
          </span>
          {subLabel && (
            <span className={`font-mono text-[9.5px] mt-1 tabular-nums ${textTone}`}>
              {subLabel}
            </span>
          )}
        </div>
      </div>

      {label && (
        <span className="text-[10px] font-medium uppercase tracking-wider text-zinc-400">
          {label}
        </span>
      )}
    </div>
  )
}

/**
 * Minimalist Candlestick / Range-Whisker Bar for MAE & RMSE Error Spread
 */
export function WhiskerErrorChartSvg({ mae = 0, rmse = 0, unitLabel = '' }) {
  const [hovered, setHovered] = useState(null)
  const { ref, inView } = useReplayInView({ threshold: 0.15 })
  const safeMae = Math.max(0, toSafeNumber(mae, 0))
  const safeRmse = Math.max(safeMae, toSafeNumber(rmse, 0))
  const scaleMax = Math.max(safeRmse, 0.0001) * 1.2
  const trackLeft = 20
  const trackRight = 260
  const trackSpan = trackRight - trackLeft

  const maeEnd = trackLeft + Math.max(18, (safeMae / scaleMax) * trackSpan)
  const rmseEnd = trackLeft + Math.max(maeEnd - trackLeft + 10, (safeRmse / scaleMax) * trackSpan)
  const ratio = safeMae > 0 ? (safeRmse / safeMae).toFixed(2) : '1.00'

  const activeTip =
    hovered === 'mae'
      ? `MAE ${formatFixedMetric(safeMae, 4)} ${unitLabel} (rerata error)`
      : hovered === 'rmse'
        ? `RMSE ${formatFixedMetric(safeRmse, 4)} ${unitLabel} (sebaran puncak)`
        : `Spread RMSE/MAE ${ratio}x`

  const liveMaeWidth = inView ? Math.max(14, maeEnd - trackLeft) : 0

  return (
    <div ref={ref} className="space-y-2">
      <div className="flex items-center justify-between gap-2 text-[10.5px]">
        <span className="uppercase tracking-wider text-zinc-500 font-medium">
          Error Whisker (MAE / RMSE)
        </span>
        <span className="font-mono text-zinc-300 tabular-nums truncate">{activeTip}</span>
      </div>

      <svg
        viewBox="0 0 280 86"
        className="w-full h-auto block"
        role="img"
        aria-label={`Whisker error MAE ${formatFixedMetric(safeMae, 4)} dan RMSE ${formatFixedMetric(safeRmse, 4)} ${unitLabel}`}
      >
        {[20, 80, 140, 200, 260].map((x) => (
          <line
            key={x}
            x1={x}
            y1="12"
            x2={x}
            y2="62"
            stroke="rgba(255,255,255,0.07)"
            strokeDasharray="2 3"
          />
        ))}

        <line x1={trackLeft} y1="38" x2={trackRight} y2="38" stroke="rgba(255,255,255,0.12)" />

        {/* RMSE Outer Whisker */}
        <g
          onMouseEnter={() => setHovered('rmse')}
          onMouseLeave={() => setHovered(null)}
          className="cursor-pointer transition-opacity duration-500 ease-out"
          style={{ opacity: inView ? 1 : 0.15 }}
        >
          <line
            x1={trackLeft}
            y1="38"
            x2={inView ? rmseEnd : trackLeft + 6}
            y2="38"
            stroke="#f59e0b"
            strokeWidth={hovered === 'rmse' ? '3' : '2.2'}
            strokeLinecap="round"
          />
          <line x1={rmseEnd} y1="25" x2={rmseEnd} y2="51" stroke="#f59e0b" strokeWidth="2.2" />
          <circle cx={rmseEnd} cy="38" r={hovered === 'rmse' ? '4.5' : '3.2'} fill="#f59e0b" />
        </g>

        {/* MAE Inner Candlestick Body */}
        <g
          onMouseEnter={() => setHovered('mae')}
          onMouseLeave={() => setHovered(null)}
          className="cursor-pointer"
        >
          <rect
            x={trackLeft}
            y="26"
            width={liveMaeWidth}
            height="24"
            rx="5"
            fill="rgba(16,185,129,0.22)"
            stroke="#10b981"
            strokeWidth={hovered === 'mae' ? '2' : '1.4'}
            className="chart-bar-replay"
          />
          {inView && (
            <line
              x1={trackLeft + (maeEnd - trackLeft) * 0.5}
              y1="27"
              x2={trackLeft + (maeEnd - trackLeft) * 0.5}
              y2="49"
              stroke="#6ee7b7"
              strokeWidth="1.2"
              strokeDasharray="2 2"
            />
          )}
        </g>

        <text
          x={trackLeft}
          y="78"
          fill="#6ee7b7"
          fontSize="9.5"
          fontFamily="JetBrains Mono, ui-monospace, monospace"
        >
          MAE {formatFixedMetric(safeMae, 4)} {unitLabel}
        </text>
        <text
          x={trackRight}
          y="78"
          textAnchor="end"
          fill="#fcd34d"
          fontSize="9.5"
          fontFamily="JetBrains Mono, ui-monospace, monospace"
        >
          RMSE {formatFixedMetric(safeRmse, 4)} {unitLabel}
        </text>
      </svg>
    </div>
  )
}

function buildSmoothPath(coords) {
  if (coords.length < 2) return ''
  let d = `M ${coords[0].x} ${coords[0].y}`
  for (let i = 0; i < coords.length - 1; i += 1) {
    const p0 = coords[i]
    const p1 = coords[i + 1]
    const midX = Number(((p0.x + p1.x) / 2).toFixed(1))
    d += ` C ${midX} ${p0.y}, ${midX} ${p1.y}, ${p1.x} ${p1.y}`
  }
  return d
}

/**
 * Investment-Style Smooth Area Line Chart with Interactive Hover Crosshair & Replay Animation
 */
export function SmoothAreaLineChartSvg({
  points = [],
  title = '',
  valueSuffix = '%',
  tone = 'emerald',
  maxY = 100,
  showDiagonalBaseline = false,
  yTicks = [0, 50, 100],
}) {
  const gradId = useId()
  const clipId = useId()
  const [hoverIdx, setHoverIdx] = useState(null)
  const { ref, inView } = useReplayInView({ threshold: 0.15 })

  if (!points || points.length < 2) return null

  const strokeColor = tone === 'amber' ? '#f59e0b' : '#10b981'
  const padL = 34
  const padR = 14
  const padT = 16
  const padB = 26
  const width = 360
  const height = 148
  const plotW = width - padL - padR
  const plotH = height - padT - padB

  const coords = points.map((pt, idx) => {
    const x = padL + (idx / (points.length - 1)) * plotW
    const ratio = Math.max(0, Math.min(1, toSafeNumber(pt.value, 0) / Math.max(1, maxY)))
    const y = padT + (1 - ratio) * plotH
    return {
      ...pt,
      x: Number(x.toFixed(1)),
      y: Number(y.toFixed(1)),
    }
  })

  const lineD = buildSmoothPath(coords)
  const areaD = `${lineD} L ${coords[coords.length - 1].x} ${padT + plotH} L ${coords[0].x} ${padT + plotH} Z`
  const activePt = hoverIdx != null ? coords[hoverIdx] : coords[coords.length - 1]

  return (
    <div ref={ref} className="space-y-2">
      <div className="flex items-center justify-between gap-2 text-[11px]">
        <span className="uppercase tracking-wider text-zinc-400 font-medium truncate">
          {title}
        </span>
        {activePt && (
          <span className="font-mono text-[11px] tabular-nums text-zinc-200 shrink-0">
            <span className="text-zinc-500 mr-1.5">{activePt.label}</span>
            <strong className={tone === 'amber' ? 'text-amber-300' : 'text-emerald-300'}>
              {Number(activePt.value).toFixed(valueSuffix === '' ? 2 : 0)}
              {valueSuffix}
            </strong>
          </span>
        )}
      </div>

      <svg
        viewBox={`0 0 ${width} ${height}`}
        className="w-full h-auto block select-none"
        role="img"
        aria-label={title || 'Area Line Chart'}
        onMouseLeave={() => setHoverIdx(null)}
      >
        <defs>
          <linearGradient id={gradId} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={strokeColor} stopOpacity="0.28" />
            <stop offset="100%" stopColor={strokeColor} stopOpacity="0.01" />
          </linearGradient>
          <clipPath id={clipId}>
            <rect
              x={padL - 2}
              y={0}
              width={inView ? plotW + 10 : 0}
              height={height}
              className="chart-bar-replay"
            />
          </clipPath>
        </defs>

        {yTicks.map((tick) => {
          const y = padT + (1 - tick / Math.max(1, maxY)) * plotH
          return (
            <g key={tick}>
              <line
                x1={padL}
                y1={y}
                x2={width - padR}
                y2={y}
                stroke="rgba(255,255,255,0.08)"
                strokeDasharray="3 3"
              />
              <text
                x={padL - 6}
                y={y + 3}
                textAnchor="end"
                fill="#71717a"
                fontSize="8.5"
                fontFamily="JetBrains Mono, ui-monospace, monospace"
              >
                {tick}
                {valueSuffix}
              </text>
            </g>
          )
        })}

        {showDiagonalBaseline && (
          <line
            x1={padL}
            y1={padT + plotH}
            x2={width - padR}
            y2={padT}
            stroke="rgba(148,163,184,0.32)"
            strokeWidth="1"
            strokeDasharray="4 4"
          />
        )}

        {/* Replay-Revealed Gradient Area + Smooth Curve */}
        <g clipPath={`url(#${clipId})`}>
          <path d={areaD} fill={`url(#${gradId})`} />
          <path
            d={lineD}
            fill="none"
            stroke={strokeColor}
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </g>

        {hoverIdx != null && coords[hoverIdx] && (
          <g pointerEvents="none">
            <line
              x1={coords[hoverIdx].x}
              y1={padT}
              x2={coords[hoverIdx].x}
              y2={padT + plotH}
              stroke="rgba(255,255,255,0.22)"
              strokeDasharray="2 2"
            />
            <circle
              cx={coords[hoverIdx].x}
              cy={coords[hoverIdx].y}
              r="5.5"
              fill={strokeColor}
              fillOpacity="0.22"
            />
            <circle
              cx={coords[hoverIdx].x}
              cy={coords[hoverIdx].y}
              r="3"
              fill={strokeColor}
              stroke="#0e1013"
              strokeWidth="1.2"
            />
          </g>
        )}

        {coords.map((pt, idx) => {
          const showLabel =
            idx === 0 ||
            idx === coords.length - 1 ||
            idx % Math.max(1, Math.floor(coords.length / 4)) === 0
          const hitW = plotW / Math.max(1, coords.length - 1)
          return (
            <g key={`${pt.label}-${idx}`}>
              {showLabel && (
                <text
                  x={pt.x}
                  y={height - 6}
                  textAnchor="middle"
                  fill="#71717a"
                  fontSize="8.5"
                  fontFamily="JetBrains Mono, ui-monospace, monospace"
                >
                  {pt.label}
                </text>
              )}
              <rect
                x={Math.max(padL, pt.x - hitW / 2)}
                y={padT}
                width={hitW}
                height={plotH}
                fill="transparent"
                className="cursor-crosshair"
                onMouseEnter={() => setHoverIdx(idx)}
              />
            </g>
          )
        })}
      </svg>
    </div>
  )
}

/**
 * Lightweight 5-Axis Radar / Spider Chart with Replayable Scale Animation
 */
export function FactorRadarChartSvg({
  axes = [],
  tone = 'emerald',
  title = 'Radar Keseimbangan Faktor',
}) {
  const [hoveredIdx, setHoveredIdx] = useState(null)
  const { ref, inView } = useReplayInView({ threshold: 0.15 })
  if (!axes || axes.length < 3) return null

  const items = axes.slice(0, 5)
  const maxVal = Math.max(...items.map((a) => toSafeNumber(a.value, 0)), 1)
  const cx = 135
  const cy = 108
  const maxR = 68
  const strokeColor = tone === 'amber' ? '#f59e0b' : '#10b981'
  const fillColor = tone === 'amber' ? 'rgba(245,158,11,0.18)' : 'rgba(16,185,129,0.18)'

  const getPoint = (idx, radius) => {
    const angle = -Math.PI / 2 + (idx * 2 * Math.PI) / items.length
    return {
      x: Number((cx + Math.cos(angle) * radius).toFixed(1)),
      y: Number((cy + Math.sin(angle) * radius).toFixed(1)),
    }
  }

  const dataPoints = items.map((item, idx) => {
    const norm = Math.max(0.18, Math.min(1, toSafeNumber(item.value, 0) / maxVal))
    return {
      ...item,
      ...getPoint(idx, norm * maxR),
      labelPos: getPoint(idx, maxR + 18),
    }
  })

  const polygonStr = dataPoints.map((p) => `${p.x},${p.y}`).join(' ')
  const activeAxis = hoveredIdx != null ? dataPoints[hoveredIdx] : dataPoints[0]

  return (
    <div ref={ref} className="space-y-2">
      <div className="flex items-center justify-between gap-2 text-[11px]">
        <span className="uppercase tracking-wider text-zinc-400 font-medium truncate">
          {title}
        </span>
        {activeAxis && (
          <span className="font-mono text-[11px] tabular-nums text-zinc-200 shrink-0">
            {activeAxis.label}{' '}
            <strong className={tone === 'amber' ? 'text-amber-300' : 'text-emerald-300'}>
              {toSafeNumber(activeAxis.value, 0).toFixed(1)}%
            </strong>
          </span>
        )}
      </div>

      <svg
        viewBox="0 0 270 216"
        className="w-full h-auto max-h-[220px] mx-auto block select-none"
        role="img"
        aria-label={title}
        onMouseLeave={() => setHoveredIdx(null)}
      >
        {[0.33, 0.66, 1].map((scale) => {
          const ringPts = items
            .map((_, idx) => {
              const p = getPoint(idx, maxR * scale)
              return `${p.x},${p.y}`
            })
            .join(' ')
          return (
            <polygon
              key={scale}
              points={ringPts}
              fill="none"
              stroke="rgba(255,255,255,0.09)"
              strokeDasharray={scale < 1 ? '2 3' : undefined}
            />
          )
        })}

        {items.map((item, idx) => {
          const edge = getPoint(idx, maxR)
          return (
            <line
              key={item.label}
              x1={cx}
              y1={cy}
              x2={edge.x}
              y2={edge.y}
              stroke="rgba(255,255,255,0.08)"
            />
          )
        })}

        {/* Replay-Animated Data Polygon */}
        <polygon
          points={polygonStr}
          fill={fillColor}
          stroke={strokeColor}
          strokeWidth="1.8"
          strokeLinejoin="round"
          className="chart-polygon-replay"
          style={{
            transform: inView ? 'scale(1)' : 'scale(0.35)',
            opacity: inView ? 1 : 0.15,
          }}
        />

        {dataPoints.map((pt, idx) => {
          const isHot = hoveredIdx === idx
          const anchor =
            pt.labelPos.x < cx - 10 ? 'end' : pt.labelPos.x > cx + 10 ? 'start' : 'middle'
          return (
            <g
              key={pt.label}
              onMouseEnter={() => setHoveredIdx(idx)}
              className="cursor-pointer"
            >
              <circle
                cx={pt.x}
                cy={pt.y}
                r={isHot ? '5.5' : '3.2'}
                fill={strokeColor}
                stroke="#0e1013"
                strokeWidth="1.2"
                className="transition-opacity duration-500"
                style={{ opacity: inView ? 1 : 0 }}
              />
              <text
                x={pt.labelPos.x}
                y={pt.labelPos.y + 3}
                textAnchor={anchor}
                fill={isHot ? '#f4f4f5' : '#a1a1aa'}
                fontSize="9.5"
                fontWeight={isHot ? '600' : '500'}
              >
                {pt.label}
              </text>
            </g>
          )
        })}
      </svg>
    </div>
  )
}

export function DualRateBarsSvg({ precisionPct = 0, recallPct = 0 }) {
  const { ref, inView } = useReplayInView({ threshold: 0.15 })
  const prec = Math.max(0, Math.min(100, toSafeNumber(precisionPct, 0)))
  const rec = Math.max(0, Math.min(100, toSafeNumber(recallPct, 0)))
  const f1 = prec + rec > 0 ? (2 * prec * rec) / (prec + rec) : 0

  const rows = [
    { key: 'PREC', pct: prec, color: '#10b981' },
    { key: 'RECALL', pct: rec, color: '#f59e0b' },
  ]

  return (
    <div ref={ref} className="space-y-2">
      <div className="flex items-center justify-between text-[10px]">
        <span className="uppercase tracking-wider text-zinc-500 font-medium">
          Precision / Recall
        </span>
        <span className="font-mono text-zinc-400 tabular-nums">F1 {f1.toFixed(1)}%</span>
      </div>

      <svg
        viewBox="0 0 260 64"
        className="w-full h-auto block"
        role="img"
        aria-label={`Precision ${prec.toFixed(1)}% dan Recall ${rec.toFixed(1)}%`}
      >
        {[54, 102, 150, 198].map((x) => (
          <line
            key={x}
            x1={x}
            y1="4"
            x2={x}
            y2="56"
            stroke="rgba(255,255,255,0.08)"
            strokeDasharray="2 3"
          />
        ))}

        {rows.map((row, idx) => {
          const y = idx === 0 ? 9 : 36
          const barMaxW = 144
          const barW = inView ? Math.max(6, (row.pct / 100) * barMaxW) : 0
          return (
            <g key={row.key}>
              <text
                x="0"
                y={y + 11}
                fill="#a1a1aa"
                fontSize="9.5"
                fontFamily="JetBrains Mono, ui-monospace, monospace"
              >
                {row.key}
              </text>
              <rect
                x="54"
                y={y + 2}
                width={barMaxW}
                height="11"
                rx="4"
                fill="rgba(255,255,255,0.05)"
              />
              <rect
                x="54"
                y={y + 2}
                width={barW}
                height="11"
                rx="4"
                fill={row.color}
                fillOpacity="0.85"
                className="chart-bar-replay"
                style={{ transitionDelay: `${idx * 80}ms` }}
              />
              <text
                x="256"
                y={y + 11}
                textAnchor="end"
                fill="#e4e4e7"
                fontSize="9.5"
                fontFamily="JetBrains Mono, ui-monospace, monospace"
              >
                {row.pct.toFixed(1)}%
              </text>
            </g>
          )
        })}
      </svg>
    </div>
  )
}

export function DatasetSplitSvg({ totalRecords = 0, trainSamples = 0, testSamples = 0, subtitle }) {
  const { ref, inView } = useReplayInView({ threshold: 0.15 })
  const total = formatSafeInt(totalRecords, 0)
  const train = formatSafeInt(trainSamples, 0)
  const test = formatSafeInt(testSamples, 0)
  const sum = train + test
  const trainPct = sum > 0 ? Math.round((train / sum) * 100) : 80
  const testPct = 100 - trainPct
  const trainW = Math.max(12, (trainPct / 100) * 216)
  const testW = Math.max(8, (testPct / 100) * 216)

  return (
    <div ref={ref} className="space-y-2">
      <div className="flex items-baseline justify-between gap-2">
        <span className="text-[10px] uppercase tracking-wider text-zinc-500 font-medium">
          Dataset Split
        </span>
        <span className="font-mono text-sm font-semibold text-zinc-100 tabular-nums">
          {total.toLocaleString('en-US')}
        </span>
      </div>

      <svg viewBox="0 0 220 14" className="w-full h-auto block" aria-hidden="true">
        <rect x="0" y="3" width="220" height="8" rx="4" fill="rgba(255,255,255,0.06)" />
        <rect
          x="0"
          y="3"
          width={inView ? trainW : 0}
          height="8"
          rx="4"
          fill="#10b981"
          fillOpacity="0.82"
          className="chart-bar-replay"
        />
        <rect
          x={trainW + 3}
          y="3"
          width={inView ? testW : 0}
          height="8"
          rx="4"
          fill="#71717a"
          fillOpacity="0.8"
          className="chart-bar-replay"
          style={{ transitionDelay: '100ms' }}
        />
      </svg>

      <div className="flex items-center justify-between font-mono text-[10px] text-zinc-400 tabular-nums">
        <span>Train {trainPct}%</span>
        <span>Test {testPct}%</span>
      </div>

      {subtitle && (
        <p className="font-mono text-[10px] text-zinc-500 truncate">{subtitle}</p>
      )}
    </div>
  )
}
