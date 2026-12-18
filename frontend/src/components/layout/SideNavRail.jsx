const SECTIONS = [
  { id: 'beranda', num: '01', label: 'Beranda' },
  { id: 'simulasi', num: '02', label: 'Simulasi' },
  { id: 'metodologi', num: '03', label: 'Cara Kerja' },
]

export default function SideNavRail({ activeSection, onNavigate }) {
  const activeIdx = Math.max(
    0,
    SECTIONS.findIndex((sec) => sec.id === activeSection)
  )

  return (
    <aside
      aria-label="Navigasi Cepat Seksi"
      className="hidden xl:flex fixed right-5 top-1/2 -translate-y-1/2 z-[1050] flex-col items-end"
    >
      <div className="relative flex flex-col items-end gap-2.5 pr-3">
        {/* Subtle vertical deck rail + GPU sliding active pill */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute right-0 top-1.5 bottom-1.5 w-[2px] rounded-full bg-white/10 overflow-hidden"
        >
          <span
            className="tab-indicator-ease block w-full h-1/3 rounded-full bg-emerald-400 shadow-[0_0_10px_rgba(16,185,129,0.65)]"
            style={{ transform: `translate3d(0, ${activeIdx * 100}%, 0)` }}
          />
        </div>

        {SECTIONS.map((sec) => {
          const isActive = activeSection === sec.id
          return (
            <button
              key={sec.id}
              type="button"
              onClick={() => onNavigate(sec.id)}
              aria-current={isActive ? 'page' : undefined}
              className="group flex items-center gap-2 py-1 cursor-pointer focus:outline-none"
              title={`${sec.num} — ${sec.label}`}
            >
              <span
                className={`text-[11px] font-medium transition-all duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] ${
                  isActive
                    ? 'opacity-100 translate-x-0 text-zinc-100'
                    : 'opacity-0 translate-x-2 pointer-events-none group-hover:opacity-100 group-hover:translate-x-0 text-zinc-400'
                }`}
              >
                {sec.label}
              </span>
              <span
                className={`font-mono text-[10px] tabular-nums transition-all duration-300 ${
                  isActive
                    ? 'text-emerald-400 font-semibold scale-105'
                    : 'text-zinc-600 group-hover:text-zinc-300'
                }`}
              >
                {sec.num}
              </span>
            </button>
          )
        })}
      </div>
    </aside>
  )
}
