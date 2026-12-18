const STATIONARY_STATES = [
  { id: 'sunny', label: 'Sunny', prob: 0.509, color: '#10b981', textClass: 'text-emerald-300' },
  { id: 'cloudy', label: 'Cloudy', prob: 0.273, color: '#a1a1aa', textClass: 'text-zinc-200' },
  { id: 'rainy', label: 'Rainy', prob: 0.218, color: '#f59e0b', textClass: 'text-amber-300' },
]

export default function MarkovSection() {
  return (
    <div className="rounded-xl bg-[#13161b] border border-white/10 overflow-hidden flex flex-col divide-y divide-white/10">
      <div className="px-4 py-3 bg-[#101318] flex items-center justify-between gap-2">
        <div className="flex items-center gap-2 min-w-0">
          <span className="text-[11px] font-mono font-medium uppercase tracking-wider text-emerald-400 shrink-0">
            Teori 01
          </span>
          <span className="text-zinc-600">&bull;</span>
          <h4 className="text-sm font-semibold text-zinc-100 truncate">
            Markov Chain &amp; Distribusi Stasioner
          </h4>
        </div>
        <span className="font-mono text-[11px] px-2 py-0.5 rounded bg-emerald-500/10 border border-emerald-500/25 text-emerald-300 shrink-0">
          &pi;A = &pi;
        </span>
      </div>

      {/* SVG 3-State Transition Graph */}
      <div className="p-4 bg-[#0e1013]/55 space-y-3.5 flex-1 flex flex-col justify-between">
        <svg
          viewBox="0 0 360 116"
          className="w-full h-[116px] block"
          role="img"
          aria-label="Diagram transisi Markov 3 state: Sunny, Cloudy, Rainy"
        >
          <defs>
            <marker
              id="mk-arrow"
              viewBox="0 0 8 8"
              refX="6"
              refY="4"
              markerWidth="5"
              markerHeight="5"
              orient="auto"
            >
              <path d="M0,1 L7,4 L0,7 Z" fill="#71717a" />
            </marker>
          </defs>

          {/* Curved bidirectional transition arcs */}
          <path
            d="M 90 46 Q 134 14 154 46"
            fill="none"
            stroke="rgba(16,185,129,0.5)"
            strokeWidth="1.4"
            markerEnd="url(#mk-arrow)"
          />
          <path
            d="M 154 70 Q 134 102 90 70"
            fill="none"
            stroke="rgba(255,255,255,0.22)"
            strokeWidth="1.3"
            strokeDasharray="3 2"
            markerEnd="url(#mk-arrow)"
          />
          <path
            d="M 206 46 Q 228 14 270 46"
            fill="none"
            stroke="rgba(245,158,11,0.5)"
            strokeWidth="1.4"
            markerEnd="url(#mk-arrow)"
          />
          <path
            d="M 270 70 Q 228 102 206 70"
            fill="none"
            stroke="rgba(255,255,255,0.22)"
            strokeWidth="1.3"
            strokeDasharray="3 2"
            markerEnd="url(#mk-arrow)"
          />

          <text
            x="122"
            y="22"
            textAnchor="middle"
            fill="#71717a"
            fontSize="9"
            fontFamily="ui-monospace, SFMono-Regular, Menlo, monospace"
          >
            A₁₂
          </text>
          <text
            x="238"
            y="22"
            textAnchor="middle"
            fill="#71717a"
            fontSize="9"
            fontFamily="ui-monospace, SFMono-Regular, Menlo, monospace"
          >
            A₂₃
          </text>

          {/* 3 Weather Nodes */}
          {[
            { cx: 60, label: 'Sunny', val: '0.509', stroke: '#10b981', fill: 'rgba(16,185,129,0.12)', text: '#6ee7b7' },
            { cx: 180, label: 'Cloudy', val: '0.273', stroke: '#a1a1aa', fill: 'rgba(255,255,255,0.05)', text: '#e4e4e7' },
            { cx: 300, label: 'Rainy', val: '0.218', stroke: '#f59e0b', fill: 'rgba(245,158,11,0.12)', text: '#fcd34d' },
          ].map((node) => (
            <g key={node.label}>
              <circle
                cx={node.cx}
                cy="58"
                r="30"
                fill={node.fill}
                stroke={node.stroke}
                strokeWidth="1.5"
              />
              <text
                x={node.cx}
                y="55"
                textAnchor="middle"
                fill="#f4f4f5"
                fontSize="10.5"
                fontWeight="600"
              >
                {node.label}
              </text>
              <text
                x={node.cx}
                y="69"
                textAnchor="middle"
                fill={node.text}
                fontSize="10"
                fontFamily="ui-monospace, SFMono-Regular, Menlo, monospace"
              >
                {node.val}
              </text>
            </g>
          ))}
        </svg>

        {/* Stationary Distribution Stacked Bar */}
        <div className="space-y-2">
          <div className="flex items-center justify-between text-[10px] uppercase tracking-wider text-zinc-500">
            <span>Distribusi Stasioner (&pi;)</span>
            <span className="font-mono text-zinc-400">&Sigma; = 1.000</span>
          </div>

          <svg viewBox="0 0 320 14" className="w-full h-3.5 block" aria-hidden="true">
            <rect x="0" y="3" width="161" height="8" rx="4" fill="#10b981" fillOpacity="0.85" />
            <rect x="164" y="3" width="85" height="8" rx="4" fill="#a1a1aa" fillOpacity="0.7" />
            <rect x="252" y="3" width="68" height="8" rx="4" fill="#f59e0b" fillOpacity="0.85" />
          </svg>

          <div className="grid grid-cols-3 gap-2 font-mono text-[11px] tabular-nums">
            {STATIONARY_STATES.map((s) => (
              <div
                key={s.id}
                className="flex items-center justify-between px-2 py-1 rounded bg-[#13161b] border border-white/[0.07]"
              >
                <span className="text-zinc-400">{s.label}</span>
                <span className={s.textClass}>{(s.prob * 100).toFixed(1)}%</span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  )
}
