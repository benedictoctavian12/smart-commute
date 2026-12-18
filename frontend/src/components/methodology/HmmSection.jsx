export default function HmmSection() {
  return (
    <div className="rounded-xl bg-[#13161b] border border-white/10 overflow-hidden flex flex-col divide-y divide-white/10">
      <div className="px-4 py-3 bg-[#101318] flex items-center justify-between gap-2">
        <div className="flex items-center gap-2 min-w-0">
          <span className="text-[11px] font-mono font-medium uppercase tracking-wider text-amber-400 shrink-0">
            Teori 02
          </span>
          <span className="text-zinc-600">&bull;</span>
          <h4 className="text-sm font-semibold text-zinc-100 truncate">
            Hidden Markov Model (HMM)
          </h4>
        </div>
        <span className="font-mono text-[11px] px-2 py-0.5 rounded bg-amber-500/10 border border-amber-500/25 text-amber-300 shrink-0">
          A &bull; B
        </span>
      </div>

      {/* 2-Layer SVG Architecture Diagram: Hidden States -> Observed Emissions */}
      <div className="p-4 bg-[#0e1013]/55 space-y-3.5 flex-1 flex flex-col justify-between">
        <svg
          viewBox="0 0 360 124"
          className="w-full h-[124px] block"
          role="img"
          aria-label="Diagram Hidden Markov Model dari Hidden States ke Observed Emissions"
        >
          <defs>
            <marker
              id="hmm-arr-em"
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
              id="hmm-arr-am"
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

          {/* Row Labels */}
          <text
            x="4"
            y="13"
            fill="#6ee7b7"
            fontSize="9"
            fontFamily="ui-monospace, SFMono-Regular, Menlo, monospace"
          >
            HIDDEN STATES (Xₜ)
          </text>
          <text
            x="4"
            y="120"
            fill="#a1a1aa"
            fontSize="9"
            fontFamily="ui-monospace, SFMono-Regular, Menlo, monospace"
          >
            OBSERVED EMISSIONS (Yₜ)
          </text>

          {/* Transition Matrix A Arrow */}
          <line
            x1="146"
            y1="38"
            x2="212"
            y2="38"
            stroke="#10b981"
            strokeWidth="1.5"
            markerEnd="url(#hmm-arr-em)"
          />
          <text
            x="180"
            y="30"
            textAnchor="middle"
            fill="#6ee7b7"
            fontSize="9.5"
            fontFamily="ui-monospace, SFMono-Regular, Menlo, monospace"
          >
            Matrix A
          </text>

          {/* Hidden Nodes */}
          <rect
            x="16"
            y="20"
            width="128"
            height="36"
            rx="8"
            fill="rgba(16,185,129,0.08)"
            stroke="rgba(16,185,129,0.5)"
            strokeDasharray="4 3"
          />
          <text x="80" y="36" textAnchor="middle" fill="#f4f4f5" fontSize="10.5" fontWeight="600">
            Cuaca Mikro
          </text>
          <text
            x="80"
            y="49"
            textAnchor="middle"
            fill="#6ee7b7"
            fontSize="9"
            fontFamily="ui-monospace, SFMono-Regular, Menlo, monospace"
          >
            X₁ (Latent)
          </text>

          <rect
            x="216"
            y="20"
            width="128"
            height="36"
            rx="8"
            fill="rgba(245,158,11,0.08)"
            stroke="rgba(245,158,11,0.5)"
            strokeDasharray="4 3"
          />
          <text x="280" y="36" textAnchor="middle" fill="#f4f4f5" fontSize="10.5" fontWeight="600">
            Kepadatan Ruas
          </text>
          <text
            x="280"
            y="49"
            textAnchor="middle"
            fill="#fcd34d"
            fontSize="9"
            fontFamily="ui-monospace, SFMono-Regular, Menlo, monospace"
          >
            X₂ (Latent)
          </text>

          {/* Emission Matrix B Arrows */}
          <line
            x1="80"
            y1="56"
            x2="80"
            y2="78"
            stroke="#f59e0b"
            strokeWidth="1.4"
            strokeDasharray="3 2"
            markerEnd="url(#hmm-arr-am)"
          />
          <line
            x1="280"
            y1="56"
            x2="280"
            y2="78"
            stroke="#f59e0b"
            strokeWidth="1.4"
            strokeDasharray="3 2"
            markerEnd="url(#hmm-arr-am)"
          />
          <text
            x="180"
            y="71"
            textAnchor="middle"
            fill="#fcd34d"
            fontSize="9"
            fontFamily="ui-monospace, SFMono-Regular, Menlo, monospace"
          >
            Matrix B: P(Y | X)
          </text>

          {/* Observed Nodes */}
          <rect
            x="16"
            y="81"
            width="128"
            height="28"
            rx="7"
            fill="#13161b"
            stroke="rgba(255,255,255,0.16)"
          />
          <text x="80" y="99" textAnchor="middle" fill="#e4e4e7" fontSize="10.5" fontWeight="500">
            Waktu Tempuh (Y₁)
          </text>

          <rect
            x="216"
            y="81"
            width="128"
            height="28"
            rx="7"
            fill="#13161b"
            stroke="rgba(255,255,255,0.16)"
          />
          <text x="280" y="99" textAnchor="middle" fill="#e4e4e7" fontSize="10.5" fontWeight="500">
            Risiko Telat (Y₂)
          </text>
        </svg>

        {/* Compact 2-Column Legend */}
        <div className="grid grid-cols-2 gap-2 font-mono text-[10.5px]">
          <div className="px-2.5 py-2 rounded-lg bg-[#13161b] border border-white/[0.08]">
            <span className="text-emerald-300 font-semibold block">Matrix A</span>
            <span className="text-zinc-400">Transisi antar state</span>
          </div>
          <div className="px-2.5 py-2 rounded-lg bg-[#13161b] border border-white/[0.08]">
            <span className="text-amber-300 font-semibold block">Matrix B</span>
            <span className="text-zinc-400">Kalibrasi P(Y | X)</span>
          </div>
        </div>
      </div>
    </div>
  )
}
