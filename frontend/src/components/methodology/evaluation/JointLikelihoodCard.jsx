export default function JointLikelihoodCard() {
  return (
    <div className="rounded-xl bg-[#13161b] border border-white/10 overflow-hidden divide-y divide-white/10">
      <div className="px-4 py-3 bg-[#101318] flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <span className="text-[11px] font-mono font-medium uppercase tracking-wider text-emerald-400">
            Kalkulasi
          </span>
          <span className="text-zinc-600">&bull;</span>
          <h4 className="text-sm font-semibold text-zinc-100">
            Alur Probabilitas Bersama (Joint Likelihood)
          </h4>
        </div>
        <span className="font-mono text-[10.5px] text-zinc-400">
          Rantai State Xₜ &rarr; Observasi Yₜ
        </span>
      </div>

      {/* Crisp SVG Chain Probability Diagram */}
      <div className="p-4 bg-[#0e1013]/60 space-y-3">
        <svg
          viewBox="0 0 640 142"
          className="w-full h-auto max-h-[150px] block"
          role="img"
          aria-label="Diagram alur probabilitas Joint Likelihood P(Y; X)"
        >
          <defs>
            <marker
              id="jl-arrow-em"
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
              id="jl-arrow-am"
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

          {/* Prior π(X1) */}
          <rect
            x="10"
            y="20"
            width="74"
            height="32"
            rx="8"
            fill="rgba(16,185,129,0.1)"
            stroke="rgba(16,185,129,0.35)"
          />
          <text
            x="47"
            y="40"
            textAnchor="middle"
            fill="#6ee7b7"
            fontSize="11"
            fontFamily="ui-monospace, SFMono-Regular, Menlo, monospace"
          >
            π(X₁)
          </text>
          <line
            x1="84"
            y1="36"
            x2="124"
            y2="36"
            stroke="#10b981"
            strokeWidth="1.5"
            markerEnd="url(#jl-arrow-em)"
          />

          {/* Horizontal transition arrows */}
          <line
            x1="214"
            y1="36"
            x2="310"
            y2="36"
            stroke="#10b981"
            strokeWidth="1.5"
            markerEnd="url(#jl-arrow-em)"
          />
          <text
            x="262"
            y="26"
            textAnchor="middle"
            fill="#a1a1aa"
            fontSize="10"
            fontFamily="ui-monospace, SFMono-Regular, Menlo, monospace"
          >
            P(X₂|X₁)
          </text>

          <line
            x1="400"
            y1="36"
            x2="496"
            y2="36"
            stroke="#10b981"
            strokeWidth="1.5"
            markerEnd="url(#jl-arrow-em)"
          />
          <text
            x="448"
            y="26"
            textAnchor="middle"
            fill="#a1a1aa"
            fontSize="10"
            fontFamily="ui-monospace, SFMono-Regular, Menlo, monospace"
          >
            P(X₃|X₂)
          </text>

          {/* Hidden States X1, X2, X3 & Emissions Y1, Y2, Y3 */}
          {[
            { cx: 172, xLabel: 'X₁', xSub: 'Cuaca', yLabel: 'Y₁', ySub: 'Durasi', prob: 'P(Y₁|X₁)' },
            { cx: 358, xLabel: 'X₂', xSub: 'Arus', yLabel: 'Y₂', ySub: 'Delay', prob: 'P(Y₂|X₂)' },
            { cx: 544, xLabel: 'X₃', xSub: 'Puncak', yLabel: 'Y₃', ySub: 'Risiko', prob: 'P(Y₃|X₃)' },
          ].map((step) => (
            <g key={step.xLabel}>
              {/* Hidden node */}
              <rect
                x={step.cx - 42}
                y="14"
                width="84"
                height="44"
                rx="10"
                fill="#13161b"
                stroke="rgba(16,185,129,0.5)"
                strokeDasharray="4 3"
              />
              <text
                x={step.cx}
                y="33"
                textAnchor="middle"
                fill="#f4f4f5"
                fontSize="12"
                fontWeight="600"
                fontFamily="ui-monospace, SFMono-Regular, Menlo, monospace"
              >
                {step.xLabel}
              </text>
              <text
                x={step.cx}
                y="48"
                textAnchor="middle"
                fill="#71717a"
                fontSize="9.5"
              >
                {step.xSub}
              </text>

              {/* Emission arrow */}
              <line
                x1={step.cx}
                y1="58"
                x2={step.cx}
                y2="88"
                stroke="#f59e0b"
                strokeWidth="1.5"
                strokeDasharray="3 2"
                markerEnd="url(#jl-arrow-am)"
              />
              <text
                x={step.cx + 8}
                y="77"
                fill="#fcd34d"
                fontSize="9.5"
                fontFamily="ui-monospace, SFMono-Regular, Menlo, monospace"
              >
                {step.prob}
              </text>

              {/* Observed node */}
              <rect
                x={step.cx - 42}
                y="92"
                width="84"
                height="40"
                rx="10"
                fill="#13161b"
                stroke="rgba(255,255,255,0.16)"
              />
              <text
                x={step.cx}
                y="110"
                textAnchor="middle"
                fill="#e4e4e7"
                fontSize="12"
                fontWeight="600"
                fontFamily="ui-monospace, SFMono-Regular, Menlo, monospace"
              >
                {step.yLabel}
              </text>
              <text
                x={step.cx}
                y="124"
                textAnchor="middle"
                fill="#a1a1aa"
                fontSize="9.5"
              >
                {step.ySub}
              </text>
            </g>
          ))}
        </svg>

        <div className="bg-[#13161b] px-3.5 py-2.5 rounded-lg border border-white/10 font-mono text-[11px] sm:text-xs text-emerald-300 overflow-x-auto whitespace-nowrap">
          P(Y; X) = &pi;(X₁) &times; P(Y₁|X₁) &times; P(X₂|X₁) &times; P(Y₂|X₂) &times; P(X₃|X₂) &times; P(Y₃|X₃)
        </div>
      </div>
    </div>
  )
}
