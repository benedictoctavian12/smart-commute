const PAGES = [
  { id: 'beranda', num: '01', label: 'Beranda' },
  { id: 'simulasi', num: '02', label: 'Simulasi' },
  { id: 'metodologi', num: '03', label: 'Cara Kerja' },
]

export default function SideNavRail({ activeSection, onNavigate }) {
  const activeIdx = Math.max(
    0,
    PAGES.findIndex((sec) => sec.id === activeSection)
  )

  return (
    <aside
      aria-label="Navigasi Kartu Halaman"
      className="hidden md:flex fixed right-2.5 lg:right-4 xl:right-5 top-1/2 -translate-y-1/2 z-[1050] flex-col items-end"
    >
      <div className="relative flex flex-col items-end gap-2.5 pr-3">
        {/* Vertical deck track + GPU sliding active pill */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute right-0 top-1.5 bottom-1.5 w-[2px] rounded-full bg-white/12 overflow-hidden"
        >
          <span
            className="tab-indicator-ease block w-full h-1/3 rounded-full bg-emerald-400 shadow-[0_0_10px_rgba(16,185,129,0.7)]"
            style={{ transform: `translate3d(0, ${activeIdx * 100}%, 0)` }}
          />
        </div>

        {PAGES.map((page) => {
          const isActive = activeSection === page.id
          return (
            <button
              key={page.id}
              type="button"
              onClick={() => onNavigate(page.id)}
              aria-current={isActive ? 'page' : undefined}
              aria-label={`Pindah ke halaman ${page.label}`}
              className="group flex items-center gap-2 py-1 cursor-pointer focus:outline-none"
              title={`${page.num} — ${page.label}`}
            >
              <span
                className={`hidden xl:inline text-[11px] font-medium transition-all duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] ${
                  isActive
                    ? 'opacity-100 translate-x-0 text-zinc-100'
                    : 'opacity-0 translate-x-2 pointer-events-none group-hover:opacity-100 group-hover:translate-x-0 text-zinc-400'
                }`}
              >
                {page.label}
              </span>
              <span
                className={`hidden lg:inline font-mono text-[10px] tabular-nums transition-all duration-300 ${
                  isActive
                    ? 'text-emerald-400 font-semibold scale-105'
                    : 'text-zinc-600 group-hover:text-zinc-300'
                }`}
              >
                {page.num}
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
