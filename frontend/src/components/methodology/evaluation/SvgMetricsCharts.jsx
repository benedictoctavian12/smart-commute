import { formatFixedMetric, formatSafeInt, toSafeNumber } from './formatters'

export function RadialMetricGauge({
  valuePct = 0,
  displayValue,
  label,
  subLabel,
  tone = 'emerald',
  size = 96,
}) {
  const clamped = Math.max(0, Math.min(100, toSafeNumber(valuePct, 0)))
  const radius = 36
  const circumference = 2 * Math.PI * radius
  const dashOffset = circumference * (1 - clamped / 100)
  const strokeColor = tone === 'amber' ? '#f59e0b' : '#10b981'
  const glowColor = tone === 'amber' ? 'rgba(245,158,11,0.22)' : 'rgba(16,185,129,0.22)'
  const textTone = tone === 'amber' ? 'text-amber-300' : 'text-emerald-300'

  return (
    <div className="flex flex-col items-center gap-1.5 shrink-0">
      <div
        className="relative flex items-center justify-center"
        style={{ width: size, height: size }}
      >
        <svg viewBox="0 0 100 100" className="w-full h-full -rotate-90" aria-hidden="true">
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
            strokeWidth="7"
          />
          <circle
            cx="50"
            cy="50"
            r={radius}
            fill="none"
            stroke={glowColor}
            strokeWidth="11"
            strokeLinecap="round"
            strokeDasharray={circumference}
            strokeDashoffset={dashOffset}
            className="transition-[stroke-dashoffset] duration-700 ease-out"
          />
          <circle
            cx="50"
            cy="50"
            r={radius}
            fill="none"
            stroke={strokeColor}
            strokeWidth="6.5"
            strokeLinecap="round"
            strokeDasharray={circumference}
            strokeDashoffset={dashOffset}
            className="transition-[stroke-dashoffset] duration-700 ease-out"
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

export function ErrorComparisonSvg({ mae = 0, rmse = 0, unitLabel = '' }) {
  const safeMae = Math.max(0, toSafeNumber(mae, 0))
  const safeRmse = Math.max(0, toSafeNumber(rmse, 0))
  const scaleMax = Math.max(safeRmse, safeMae, 0.0001) * 1.15
  const maePct = Math.max(6, Math.min(100, (safeMae / scaleMax) * 100))
  const rmsePct = Math.max(6, Math.min(100, (safeRmse / scaleMax) * 100))
  const ratio = safeMae > 0 ? (safeRmse / safeMae).toFixed(2) : '1.00'

  const rows = [
    { key: 'MAE', value: safeMae, pct: maePct, color: '#10b981', textClass: 'text-emerald-300' },
    { key: 'RMSE', value: safeRmse, pct: rmsePct, color: '#f59e0b', textClass: 'text-amber-300' },
  ]

  return (
    <div className="space-y-2.5">
      <div className="flex items-center justify-between text-[10px]">
        <span className="uppercase tracking-wider text-zinc-500 font-medium">
          Error Comparison
        </span>
        <span className="font-mono text-zinc-400 tabular-nums">
          RMSE/MAE {ratio}x
        </span>
      </div>

      <svg
        viewBox="0 0 260 66"
        className="w-full h-[66px] block"
        role="img"
        aria-label={`MAE ${formatFixedMetric(safeMae, 4)} dan RMSE ${formatFixedMetric(safeRmse, 4)} ${unitLabel}`}
      >
        {/* Subtle dashed vertical gridlines */}
        {[46, 114, 182, 250].map((x) => (
          <line
            key={x}
            x1={x}
            y1="4"
            x2={x}
            y2="58"
            stroke="rgba(255,255,255,0.08)"
            strokeDasharray="2 3"
          />
        ))}

        {rows.map((row, idx) => {
          const y = idx === 0 ? 10 : 38
          const barMaxW = 136
          const barW = Math.max(8, (row.pct / 100) * barMaxW)
          return (
            <g key={row.key}>
              <text
                x="0"
                y={y + 11}
                fill="#a1a1aa"
                fontSize="10"
                fontFamily="ui-monospace, SFMono-Regular, Menlo, monospace"
              >
                {row.key}
              </text>
              <rect
                x="46"
                y={y + 2}
                width={barMaxW}
                height="12"
                rx="4"
                fill="rgba(255,255,255,0.05)"
              />
              <rect
                x="46"
                y={y + 2}
                width={barW}
                height="12"
                rx="4"
                fill={row.color}
                fillOpacity="0.85"
                className="transition-all duration-700"
              />
              <text
                x="256"
                y={y + 11}
                textAnchor="end"
                fill="#e4e4e7"
                fontSize="10"
                fontFamily="ui-monospace, SFMono-Regular, Menlo, monospace"
              >
                {formatFixedMetric(row.value, 4)} {unitLabel}
              </text>
            </g>
          )
        })}
      </svg>
    </div>
  )
}

export function DualRateBarsSvg({ precisionPct = 0, recallPct = 0 }) {
  const prec = Math.max(0, Math.min(100, toSafeNumber(precisionPct, 0)))
  const rec = Math.max(0, Math.min(100, toSafeNumber(recallPct, 0)))
  const f1 = prec + rec > 0 ? (2 * prec * rec) / (prec + rec) : 0

  const rows = [
    { key: 'PREC', pct: prec, color: '#10b981' },
    { key: 'RECALL', pct: rec, color: '#f59e0b' },
  ]

  return (
    <div className="space-y-2.5">
      <div className="flex items-center justify-between text-[10px]">
        <span className="uppercase tracking-wider text-zinc-500 font-medium">
          Precision vs Recall
        </span>
        <span className="font-mono text-zinc-400 tabular-nums">
          F1 {f1.toFixed(1)}%
        </span>
      </div>

      <svg
        viewBox="0 0 260 66"
        className="w-full h-[66px] block"
        role="img"
        aria-label={`Precision ${prec.toFixed(1)}% dan Recall ${rec.toFixed(1)}%`}
      >
        {[54, 102, 150, 198].map((x) => (
          <line
            key={x}
            x1={x}
            y1="4"
            x2={x}
            y2="58"
            stroke="rgba(255,255,255,0.08)"
            strokeDasharray="2 3"
          />
        ))}

        {rows.map((row, idx) => {
          const y = idx === 0 ? 10 : 38
          const barMaxW = 144
          const barW = Math.max(6, (row.pct / 100) * barMaxW)
          return (
            <g key={row.key}>
              <text
                x="0"
                y={y + 11}
                fill="#a1a1aa"
                fontSize="10"
                fontFamily="ui-monospace, SFMono-Regular, Menlo, monospace"
              >
                {row.key}
              </text>
              <rect
                x="54"
                y={y + 2}
                width={barMaxW}
                height="12"
                rx="4"
                fill="rgba(255,255,255,0.05)"
              />
              <rect
                x="54"
                y={y + 2}
                width={barW}
                height="12"
                rx="4"
                fill={row.color}
                fillOpacity="0.85"
                className="transition-all duration-700"
              />
              <text
                x="256"
                y={y + 11}
                textAnchor="end"
                fill="#e4e4e7"
                fontSize="10"
                fontFamily="ui-monospace, SFMono-Regular, Menlo, monospace"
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
  const total = formatSafeInt(totalRecords, 0)
  const train = formatSafeInt(trainSamples, 0)
  const test = formatSafeInt(testSamples, 0)
  const sum = train + test
  const trainPct = sum > 0 ? Math.round((train / sum) * 100) : 80
  const testPct = 100 - trainPct

  return (
    <div className="space-y-2">
      <div className="flex items-baseline justify-between gap-2">
        <span className="text-[10px] uppercase tracking-wider text-zinc-500 font-medium">
          Dataset Split
        </span>
        <span className="font-mono text-sm font-semibold text-zinc-100 tabular-nums">
          {total.toLocaleString('en-US')}
        </span>
      </div>

      <svg viewBox="0 0 220 14" className="w-full h-3.5 block" aria-hidden="true">
        <rect x="0" y="3" width="220" height="8" rx="4" fill="rgba(255,255,255,0.06)" />
        <rect
          x="0"
          y="3"
          width={Math.max(12, (trainPct / 100) * 216)}
          height="8"
          rx="4"
          fill="#10b981"
          fillOpacity="0.8"
        />
        <rect
          x={Math.max(12, (trainPct / 100) * 216) + 3}
          y="3"
          width={Math.max(8, (testPct / 100) * 216)}
          height="8"
          rx="4"
          fill="#71717a"
          fillOpacity="0.8"
        />
      </svg>

      <div className="flex items-center justify-between font-mono text-[10px] text-zinc-400 tabular-nums">
        <span>
          Train {trainPct}% ({train.toLocaleString('en-US')})
        </span>
        <span>
          Test {testPct}% ({test.toLocaleString('en-US')})
        </span>
      </div>

      {subtitle && (
        <p className="font-mono text-[10px] text-zinc-500 truncate">{subtitle}</p>
      )}
    </div>
  )
}
