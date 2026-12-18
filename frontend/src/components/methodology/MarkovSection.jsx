import { useState } from 'react'

const STATES = ['Sunny', 'Cloudy', 'Rainy']
const TRANSITION_MATRIX = [
  [0.68, 0.22, 0.10],
  [0.35, 0.40, 0.25],
  [0.24, 0.31, 0.45],
]
const STATIONARY_STATES = [
  { id: 'sunny', label: 'Sunny', prob: 0.509, textClass: 'text-emerald-300' },
  { id: 'cloudy', label: 'Cloudy', prob: 0.273, textClass: 'text-zinc-200' },
  { id: 'rainy', label: 'Rainy', prob: 0.218, textClass: 'text-amber-300' },
]

export default function MarkovSection() {
  const [hoveredCell, setHoveredCell] = useState(null)

  return (
    <div className="rounded-xl bg-[#13161b] border border-white/10 overflow-hidden flex flex-col divide-y divide-white/10">
      <div className="px-4 py-3 bg-[#101318] flex items-center justify-between gap-2">
        <div className="flex items-center gap-2 min-w-0">
          <span className="text-[11px] font-mono font-medium uppercase tracking-wider text-emerald-400 shrink-0">
            Markov
          </span>
          <span className="text-zinc-600">&bull;</span>
          <h4 className="text-sm font-semibold text-zinc-100 truncate">
            Matriks Transisi Cuaca
          </h4>
        </div>
        <span className="font-mono text-[11px] px-2 py-0.5 rounded bg-emerald-500/10 border border-emerald-500/25 text-emerald-300 shrink-0">
          &pi;A = &pi;
        </span>
      </div>

      <div className="p-4 sm:p-5 bg-[#0e1013]/55 space-y-4 flex-1 flex flex-col justify-between">
        {/* Clean Interactive 3x3 Transition Probability Matrix */}
        <div className="space-y-2">
          <div className="flex items-center justify-between text-[10.5px]">
            <span className="uppercase tracking-wider text-zinc-500 font-medium">
              Transition Matrix (A)
            </span>
            <span className="font-mono text-zinc-300 tabular-nums">
              {hoveredCell
                ? `P(${STATES[hoveredCell.c]} | ${STATES[hoveredCell.r]}) = ${TRANSITION_MATRIX[hoveredCell.r][hoveredCell.c].toFixed(2)}`
                : 'Arahkan sel untuk detail'}
            </span>
          </div>

          <div className="grid grid-cols-[62px_repeat(3,minmax(0,1fr))] gap-1.5 font-mono text-[11px] tabular-nums">
            <div />
            {STATES.map((col) => (
              <div key={col} className="text-center text-[10px] text-zinc-500 pb-0.5">
                {col}
              </div>
            ))}

            {TRANSITION_MATRIX.map((row, rIdx) => (
              <div key={STATES[rIdx]} className="contents">
                <div className="flex items-center text-[10.5px] text-zinc-400 pr-1 truncate">
                  {STATES[rIdx]}
                </div>
                {row.map((val, cIdx) => {
                  const isHot = hoveredCell?.r === rIdx && hoveredCell?.c === cIdx
                  const isRainCol = cIdx === 2
                  const bgStyle = isRainCol
                    ? `rgba(245, 158, 11, ${0.08 + val * 0.34})`
                    : `rgba(16, 185, 129, ${0.06 + val * 0.32})`
                  return (
                    <div
                      key={`${rIdx}-${cIdx}`}
                      onMouseEnter={() => setHoveredCell({ r: rIdx, c: cIdx })}
                      onMouseLeave={() => setHoveredCell(null)}
                      style={{ backgroundColor: bgStyle }}
                      className={`py-2.5 rounded-lg border text-center font-semibold transition-all cursor-default ${
                        isHot
                          ? isRainCol
                            ? 'border-amber-400/70 text-amber-200 scale-[1.03]'
                            : 'border-emerald-400/70 text-emerald-200 scale-[1.03]'
                          : 'border-white/[0.08] text-zinc-100'
                      }`}
                    >
                      {val.toFixed(2)}
                    </div>
                  )
                })}
              </div>
            ))}
          </div>
        </div>

        {/* Stationary Distribution Stacked Bar */}
        <div className="space-y-2 pt-2 border-t border-dashed border-white/10">
          <div className="flex items-center justify-between text-[10px] uppercase tracking-wider text-zinc-500">
            <span>Distribusi Stasioner (&pi;)</span>
            <span className="font-mono text-zinc-400">&Sigma; = 1.000</span>
          </div>

          <svg viewBox="0 0 320 14" className="w-full h-auto block" aria-hidden="true">
            <rect x="0" y="3" width="161" height="8" rx="4" fill="#10b981" fillOpacity="0.85" />
            <rect x="164" y="3" width="85" height="8" rx="4" fill="#94a3b8" fillOpacity="0.7" />
            <rect x="252" y="3" width="68" height="8" rx="4" fill="#f59e0b" fillOpacity="0.85" />
          </svg>

          <div className="grid grid-cols-3 gap-1.5 font-mono text-[10.5px] tabular-nums">
            {STATIONARY_STATES.map((s) => (
              <div
                key={s.id}
                className="flex items-center justify-between px-2 py-1 rounded bg-[#13161b] border border-white/[0.07]"
              >
                <span className="text-zinc-400 truncate">{s.label}</span>
                <span className={s.textClass}>{(s.prob * 100).toFixed(1)}%</span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  )
}
