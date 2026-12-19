import { useState } from 'react'
import ScrollReveal from '../three/ScrollReveal'
import { useReplayInView } from '../three/useReplayInView'

const STATES = ['Lancar / Cerah', 'Padat / Berawan', 'Macet / Hujan']
const SHORT_STATES = ['Lancar', 'Padat', 'Macet']
const TRANSITION_MATRIX = [
  [0.68, 0.22, 0.10],
  [0.35, 0.40, 0.25],
  [0.24, 0.31, 0.45],
]
const STATIONARY_STATES = [
  { id: 'lancar', label: 'Lancar / Cerah', prob: 0.509, color: '#10b981', textClass: 'text-emerald-300' },
  { id: 'padat', label: 'Padat / Berawan', prob: 0.273, color: '#94a3b8', textClass: 'text-zinc-200' },
  { id: 'macet', label: 'Macet / Hujan', prob: 0.218, color: '#f59e0b', textClass: 'text-amber-300' },
]

export default function MarkovSection() {
  const [hoveredCell, setHoveredCell] = useState(null)
  const { ref: barRef, inView: barsInView } = useReplayInView({ threshold: 0.2 })

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
      {/* Left: Interactive 3x3 Transition Matrix (Horizontal Slide-In Left) */}
      <ScrollReveal variant="slide-left" delay={50} className="lg:col-span-7 flex flex-col">
        <div className="flex-1 rounded-xl bg-[#13161b] border border-white/10 overflow-hidden flex flex-col divide-y divide-white/10">
          <div className="px-4 py-3 bg-[#101318] flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 min-w-0">
              <span className="text-[11px] font-mono font-medium uppercase tracking-wider text-emerald-400 shrink-0">
                Matrix A
              </span>
              <span className="text-zinc-600">&bull;</span>
              <h3 className="text-sm font-semibold text-zinc-100 truncate">
                Matriks Probabilitas Transisi
              </h3>
            </div>
            <span className="font-mono text-[11px] px-2 py-0.5 rounded bg-emerald-500/10 border border-emerald-500/25 text-emerald-300 shrink-0">
              &pi;A = &pi;
            </span>
          </div>

          <div className="p-4 sm:p-5 bg-[#0e1013]/55 space-y-5 flex-1 flex flex-col justify-between">
            <div className="space-y-2.5">
              <div className="flex items-center justify-between gap-2 text-[10.5px]">
                <span className="uppercase tracking-wider text-zinc-500 font-medium">
                  Dari State (t) &rarr; State (t+1)
                </span>
                <span className="font-mono text-zinc-300 tabular-nums truncate">
                  {hoveredCell
                    ? `P(${SHORT_STATES[hoveredCell.c]} | ${SHORT_STATES[hoveredCell.r]}) = ${TRANSITION_MATRIX[hoveredCell.r][hoveredCell.c].toFixed(2)}`
                    : 'Arahkan sel untuk detail'}
                </span>
              </div>

              <div className="grid grid-cols-[58px_repeat(3,minmax(0,1fr))] sm:grid-cols-[72px_repeat(3,minmax(0,1fr))] gap-1.5 font-mono text-[11px] tabular-nums">
                <div />
                {SHORT_STATES.map((col) => (
                  <div key={col} className="text-center text-[10px] text-zinc-400 pb-0.5">
                    {col}
                  </div>
                ))}

                {TRANSITION_MATRIX.map((row, rIdx) => (
                  <div key={SHORT_STATES[rIdx]} className="contents">
                    <div className="flex items-center text-[10.5px] text-zinc-400 pr-1 truncate">
                      {SHORT_STATES[rIdx]}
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
                          className={`py-3 rounded-lg border text-center font-semibold transition-all cursor-default ${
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

            {/* Stationary Distribution Replay-Animated Bars */}
            <div ref={barRef} className="space-y-3 pt-3 border-t border-dashed border-white/10">
              <div className="flex items-center justify-between text-[10.5px] uppercase tracking-wider text-zinc-500">
                <span>Distribusi Stasioner (&pi;)</span>
                <span className="font-mono text-zinc-400">&Sigma; = 1.000</span>
              </div>

              <div className="space-y-2">
                {STATIONARY_STATES.map((s, idx) => {
                  const targetPct = s.prob * 100
                  return (
                    <div
                      key={s.id}
                      className="grid grid-cols-[105px_minmax(0,1fr)_44px] sm:grid-cols-[128px_minmax(0,1fr)_48px] items-center gap-2.5 text-[11px]"
                    >
                      <span className="text-zinc-300 truncate">{s.label}</span>
                      <svg
                        viewBox="0 0 220 12"
                        preserveAspectRatio="none"
                        className="w-full h-3 block"
                        aria-hidden="true"
                      >
                        <rect x="0" y="2" width="220" height="8" rx="4" fill="rgba(255,255,255,0.06)" />
                        <rect
                          x="0"
                          y="2"
                          width={barsInView ? (targetPct / 100) * 220 : 0}
                          height="8"
                          rx="4"
                          fill={s.color}
                          fillOpacity="0.85"
                          className="chart-bar-replay"
                          style={{ transitionDelay: `${idx * 90}ms` }}
                        />
                      </svg>
                      <span className={`font-mono text-right tabular-nums ${s.textClass}`}>
                        {targetPct.toFixed(1)}%
                      </span>
                    </div>
                  )
                })}
              </div>
            </div>
          </div>
        </div>
      </ScrollReveal>

      {/* Right: Clean State Transition Graph + Concise Takeaways (Horizontal Slide-In Right) */}
      <ScrollReveal variant="slide-right" delay={110} className="lg:col-span-5 flex flex-col">
        <div className="flex-1 rounded-xl bg-[#13161b] border border-white/10 overflow-hidden flex flex-col divide-y divide-white/10">
          <div className="px-4 py-3 bg-[#101318] flex items-center justify-between gap-2">
            <span className="text-sm font-semibold text-zinc-100">
              Grafik Transisi State
            </span>
            <span className="font-mono text-[10.5px] text-zinc-400">
              Memoryless P(Xₜ₊₁ | Xₜ)
            </span>
          </div>

          <div className="p-4 sm:p-5 bg-[#0e1013]/55 flex-1 flex flex-col justify-between gap-4">
            <svg
              viewBox="0 0 320 185"
              className="w-full h-auto block"
              role="img"
              aria-label="Diagram transisi Markov antara kondisi Lancar, Padat, dan Macet"
            >
              <defs>
                <marker
                  id="mk-arr-em"
                  viewBox="0 0 8 8"
                  refX="6"
                  refY="4"
                  markerWidth="5"
                  markerHeight="5"
                  orient="auto"
                >
                  <path d="M0,1 L7,4 L0,7 Z" fill="#10b981" />
                </marker>
                <marker
                  id="mk-arr-am"
                  viewBox="0 0 8 8"
                  refX="6"
                  refY="4"
                  markerWidth="5"
                  markerHeight="5"
                  orient="auto"
                >
                  <path d="M0,1 L7,4 L0,7 Z" fill="#f59e0b" />
                </marker>
              </defs>

              {/* Directed edges */}
              <path
                d="M 102 44 Q 160 18 218 44"
                fill="none"
                stroke="#10b981"
                strokeWidth="1.5"
                strokeDasharray="5 3"
                className="pipeline-flow-line"
                markerEnd="url(#mk-arr-em)"
              />
              <text x="160" y="24" textAnchor="middle" fill="#6ee7b7" fontSize="9.5" fontFamily="JetBrains Mono, monospace">
                0.22
              </text>

              <path
                d="M 218 68 Q 160 88 102 68"
                fill="none"
                stroke="rgba(148,163,184,0.65)"
                strokeWidth="1.4"
                markerEnd="url(#mk-arr-em)"
              />
              <text x="160" y="88" textAnchor="middle" fill="#a1a1aa" fontSize="9.5" fontFamily="JetBrains Mono, monospace">
                0.35
              </text>

              <path
                d="M 244 82 Q 246 130 198 144"
                fill="none"
                stroke="#f59e0b"
                strokeWidth="1.5"
                strokeDasharray="5 3"
                className="pipeline-flow-line"
                markerEnd="url(#mk-arr-am)"
              />
              <text x="248" y="122" textAnchor="middle" fill="#fcd34d" fontSize="9.5" fontFamily="JetBrains Mono, monospace">
                0.25
              </text>

              <path
                d="M 122 144 Q 72 130 74 82"
                fill="none"
                stroke="#10b981"
                strokeWidth="1.4"
                markerEnd="url(#mk-arr-em)"
              />
              <text x="72" y="122" textAnchor="middle" fill="#6ee7b7" fontSize="9.5" fontFamily="JetBrains Mono, monospace">
                0.24
              </text>

              {/* State 1: Lancar */}
              <rect x="26" y="34" width="76" height="44" rx="10" fill="#13161b" stroke="rgba(16,185,129,0.55)" />
              <text x="64" y="54" textAnchor="middle" fill="#f4f4f5" fontSize="11" fontWeight="600">
                Lancar
              </text>
              <text x="64" y="68" textAnchor="middle" fill="#6ee7b7" fontSize="9" fontFamily="JetBrains Mono, monospace">
                stay 0.68
              </text>

              {/* State 2: Padat */}
              <rect x="218" y="34" width="76" height="44" rx="10" fill="#13161b" stroke="rgba(255,255,255,0.2)" />
              <text x="256" y="54" textAnchor="middle" fill="#f4f4f5" fontSize="11" fontWeight="600">
                Padat
              </text>
              <text x="256" y="68" textAnchor="middle" fill="#a1a1aa" fontSize="9" fontFamily="JetBrains Mono, monospace">
                stay 0.40
              </text>

              {/* State 3: Macet */}
              <rect x="122" y="126" width="76" height="44" rx="10" fill="#13161b" stroke="rgba(245,158,11,0.55)" />
              <text x="160" y="146" textAnchor="middle" fill="#f4f4f5" fontSize="11" fontWeight="600">
                Macet
              </text>
              <text x="160" y="160" textAnchor="middle" fill="#fcd34d" fontSize="9" fontFamily="JetBrains Mono, monospace">
                stay 0.45
              </text>
            </svg>

            <div className="space-y-2 pt-3 border-t border-dashed border-white/10 text-xs text-zinc-400">
              <p className="leading-relaxed">
                <strong className="text-zinc-200 font-medium">Sifat Markov:</strong> kondisi jam berikutnya cukup diprediksi dari state saat ini melalui baris matriks <span className="font-mono text-emerald-300">A</span>.
              </p>
              <p className="leading-relaxed">
                <strong className="text-zinc-200 font-medium">Keseimbangan (&pi;):</strong> dalam jangka panjang, koridor berada pada kondisi {STATES[0].toLowerCase()} sekitar <span className="font-mono text-emerald-300">50.9%</span> waktu.
              </p>
            </div>
          </div>
        </div>
      </ScrollReveal>
    </div>
  )
}
