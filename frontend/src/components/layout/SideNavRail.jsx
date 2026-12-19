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
      <div className="relative flex flex-col items-end gap-2 pr-3">
        {/* Vertical track + GPU sliding active pill */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute right-0 top-1.5 bottom-1.5 w-[2px] rounded-full bg-white/12 overflow-hidden"
        >
          <span
            className="tab-indicator-ease block w-full rounded-full bg-emerald-400 shadow-[0_0_10px_rgba(16,185,129,0.7)]"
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
              aria-label={`Gulir ke bagian ${section.label}`}
              className="group flex items-center gap-2 py-1 cursor-pointer focus:outline-none"
              title={`${section.num} — ${section.label}`}
            >
              <span
                className={`hidden xl:inline text-[11px] font-medium transition-all duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] ${
                  isActive
                    ? 'opacity-100 translate-x-0 text-zinc-100'
                    : 'opacity-0 translate-x-2 pointer-events-none group-hover:opacity-100 group-hover:translate-x-0 text-zinc-400'
                }`}
              >
                {section.label}
              </span>
              <span
                className={`hidden lg:inline font-mono text-[10px] tabular-nums transition-all duration-300 ${
                  isActive
                    ? 'text-emerald-400 font-semibold scale-105'
                    : 'text-zinc-600 group-hover:text-zinc-300'
                }`}
              >
                {section.num}
              </span>
              <span
                className={`block rounded-full transition-all duration-300 ${
                  isActive
                    ? 'w-1.5 h-1.5 bg-emerald-400 shadow-[0_0_6px_rgba(16,185,129,0.8)]'
                    : 'w-1 h-1 bg-zinc-600 group-hover:bg-zinc-300'
                }`}
              />
            </button>
          )
        })}
      </div>
    </aside>
  )
}
