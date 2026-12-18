export default function AnalysisRevealStage({ phase = 'loading', summary = null }) {
  const isExpanding = phase === 'expanding'
  const distanceKm = summary?.distance_km != null ? `${summary.distance_km} km` : null
  const weatherCond = summary?.weather_live?.condition || null

  return (
    <div
      role="status"
      aria-live="polite"
      className="relative rounded-xl bg-[#13161b] border border-emerald-500/25 overflow-hidden px-4 py-7 sm:py-8 flex flex-col items-center justify-center text-center"
    >
      {/* Expanding Soft Emerald Ring Glow */}
      <div
        aria-hidden="true"
        className={`pointer-events-none absolute w-56 h-56 rounded-full bg-emerald-500/15 blur-2xl ${
          isExpanding ? 'analysis-radar-glow' : 'opacity-25'
        }`}
      />

      {/* Concentric SVG Route Radar / Telemetry Ring */}
      <div
        className={`relative w-28 h-28 flex items-center justify-center ${
          isExpanding ? 'analysis-radar-expand' : ''
        }`}
      >
        <svg viewBox="0 0 120 120" className="w-full h-full overflow-visible" aria-hidden="true">
          {/* Outer dashed telemetry ring */}
          <circle
            cx="60"
            cy="60"
            r="52"
            fill="none"
            stroke="rgba(16,185,129,0.28)"
            strokeWidth="1.2"
            strokeDasharray="4 4"
          />
          {/* Middle radar ring */}
          <circle
            cx="60"
            cy="60"
            r="38"
            fill="rgba(16,185,129,0.04)"
            stroke="rgba(16,185,129,0.48)"
            strokeWidth="1.5"
          />
          {/* Inner precision ring */}
          <circle
            cx="60"
            cy="60"
            r="22"
            fill="rgba(16,185,129,0.10)"
            stroke="rgba(110,231,183,0.75)"
            strokeWidth="1.5"
          />
          {/* Crosshair hairlines */}
          <line x1="60" y1="4" x2="60" y2="16" stroke="rgba(16,185,129,0.5)" strokeWidth="1.2" />
          <line x1="60" y1="104" x2="60" y2="116" stroke="rgba(16,185,129,0.5)" strokeWidth="1.2" />
          <line x1="4" y1="60" x2="16" y2="60" stroke="rgba(16,185,129,0.5)" strokeWidth="1.2" />
          <line x1="104" y1="60" x2="116" y2="60" stroke="rgba(16,185,129,0.5)" strokeWidth="1.2" />

          {/* Sweeping radar arc */}
          <g className="analysis-radar-sweep">
            <path
              d="M 60 60 L 60 12 A 48 48 0 0 1 102 36 Z"
              fill="rgba(16,185,129,0.16)"
            />
            <line
              x1="60"
              y1="60"
              x2="60"
              y2="12"
              stroke="#34d399"
              strokeWidth="1.8"
              strokeLinecap="round"
            />
          </g>

          {/* 3-mode telemetry lock points */}
          <circle cx="93" cy="40" r="3" fill="#10b981" />
          <circle cx="34" cy="84" r="3" fill="#f59e0b" />
          <circle cx="88" cy="84" r="2.6" fill="#e4e4e7" />

          {/* Center beacon */}
          <circle cx="60" cy="60" r="4.5" fill="#34d399" />
        </svg>
      </div>

      {/* Crisp Status Text */}
      <div className="relative z-10 mt-3 space-y-1">
        <p className="font-mono text-[11px] uppercase tracking-[0.18em] text-emerald-400">
          {isExpanding ? 'Telemetri Rute Terkunci' : 'Analisis Multimoda Berjalan'}
        </p>
        <p className="text-sm font-semibold text-zinc-100">
          {isExpanding
            ? 'Menampilkan rekomendasi KRL, Motor & Mobil...'
            : 'Menghitung waktu tempuh, cuaca & risiko terlambat...'}
        </p>
        {isExpanding && (distanceKm || weatherCond) && (
          <p className="font-mono text-[11px] text-zinc-400 tabular-nums">
            {[distanceKm, weatherCond, '3 Moda Selesai'].filter(Boolean).join(' • ')}
          </p>
        )}
      </div>
    </div>
  )
}
