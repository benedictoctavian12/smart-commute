export default function SectionHeader({
  chapter = '01',
  kicker = '',
  title = '',
  subtitle = '',
  tone = 'emerald',
  compact = false,
}) {
  const accentText =
    tone === 'amber'
      ? 'text-amber-400'
      : tone === 'indigo'
        ? 'text-indigo-300'
        : 'text-emerald-400'
  const accentLine =
    tone === 'amber'
      ? 'bg-amber-400/55'
      : tone === 'indigo'
        ? 'bg-indigo-400/55'
        : 'bg-emerald-400/55'

  return (
    <header
      className={`relative flex flex-col md:flex-row md:items-end justify-between gap-4 ${
        compact ? 'pb-1' : 'pb-2'
      }`}
    >
      {/* Oversized Subtle Monospace Chapter Watermark */}
      <span
        aria-hidden="true"
        className="pointer-events-none select-none font-mono font-bold text-[4.75rem] sm:text-[6.25rem] md:text-[7.25rem] leading-none tracking-tighter text-zinc-100 opacity-[0.05] absolute -top-5 sm:-top-8 right-0 sm:right-2"
      >
        {chapter}
      </span>

      <div className="relative z-10 space-y-2.5 max-w-3xl">
        <div className="inline-flex items-center gap-2.5">
          <span className={`w-7 h-px ${accentLine}`} aria-hidden="true" />
          <p className={`font-mono text-[11px] font-medium uppercase tracking-[0.2em] ${accentText}`}>
            {chapter} &bull; {kicker}
          </p>
        </div>

        <h2 className="text-4xl md:text-5xl lg:text-6xl font-semibold tracking-tight leading-[1.08] text-zinc-50">
          {title}
        </h2>
      </div>

      {subtitle && (
        <p className="relative z-10 text-xs sm:text-sm text-zinc-400 max-w-sm md:text-right leading-relaxed">
          {subtitle}
        </p>
      )}
    </header>
  )
}
