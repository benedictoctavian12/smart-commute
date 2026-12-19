const SECTIONS = [
  { id: 'beranda', num: '01', label: 'Beranda' },
  { id: 'simulasi', num: '02', label: 'Simulasi' },
  { id: 'hasil', num: '03', label: 'Hasil' },
  { id: 'evaluasi', num: '04', label: 'Evaluasi' },
  { id: 'markov', num: '05', label: 'Markov' },
  { id: 'hmm', num: '06', label: 'HMM' },
]

export default function SideNavRail({ activeSection = 'beranda', onNavigate }) {
  const activeIdx = Math.max(
    0,
    SECTIONS.findIndex((sec) => sec.id === activeSection)
  )

  return (
    <aside
      aria-label="Navigasi Section Vertikal"
      className="hidden md:flex fixed right-2.5 lg:right-4 xl:right-5 top-1/2 -translate-y-1/2 z-[1050] flex-col items-end"
    >
      <div className="relative flex flex-col items-end gap-1.5 pr-3">
        {/* Vertical track + GPU sliding active pill */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute right-0 top-2 bottom-2 w-[2px] rounded-full bg-white/12 overflow-hidden"
        >
          <span
            className="tab-indicator-ease block w-full rounded-full bg-emerald-400 shadow-[0_0_10px_rgba(16,185,129,0.75)]"
            style={{
              height: `${100 / SECTIONS.length}%`,
              transform: `translate3d(0, ${activeIdx * 100}%, 0)`,
            }}
          />
        </div>

        {SECTIONS.map((section) => {
          const isActive = activeSection === section.id
          return (
            <button
              key={section.id}
              type="button"
              onClick={() => onNavigate(section.id)}
              aria-current={isActive ? 'location' : undefined}
              aria-label={`Gulir cepat ke ${section.num} ${section.label}`}
              className={`group flex items-center gap-2 px-2 py-1 rounded-full border transition-all duration-250 cursor-pointer focus:outline-none ${
                isActive
                  ? 'bg-[#13161b]/88 border-emerald-500/30 backdrop-blur-sm shadow-[0_4px_18px_rgba(0,0,0,0.35)]'
                  : 'border-transparent hover:bg-white/[0.04]'
              }`}
              title={`${section.num} — ${section.label}`}
            >
              <span
                className={`hidden xl:inline text-[11px] font-medium transition-all duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] ${
                  isActive
                    ? 'opacity-100 translate-x-0 text-zinc-50'
                    : 'opacity-0 translate-x-2 pointer-events-none group-hover:opacity-100 group-hover:translate-x-0 text-zinc-400'
                }`}
              >
                {section.label}
              </span>
              <span
                className={`hidden lg:inline font-mono text-[10px] tabular-nums transition-all duration-300 ${
                  isActive
                    ? 'text-emerald-300 font-semibold'
                    : 'text-zinc-500 group-hover:text-zinc-300'
                }`}
              >
                {section.num}
              </span>
              <span
                className={`block rounded-full transition-all duration-300 ${
                  isActive
                    ? 'w-2 h-2 bg-emerald-400 shadow-[0_0_8px_rgba(16,185,129,0.85)]'
                    : 'w-1.5 h-1.5 bg-zinc-600 group-hover:bg-zinc-300'
                }`}
              />
            </button>
          )
        })}
      </div>
    </aside>
  )
}
