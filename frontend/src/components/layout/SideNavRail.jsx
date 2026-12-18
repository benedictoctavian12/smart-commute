const SECTIONS = [
  { id: 'beranda', label: '01 Beranda' },
  { id: 'simulasi', label: '02 Simulasi' },
  { id: 'metodologi', label: '03 Metodologi' },
]

export default function SideNavRail({ activeSection, onNavigate }) {
  return (
    <aside
      aria-label="Navigasi Cepat Seksi"
      className="fixed right-2.5 sm:right-4 top-1/2 -translate-y-1/2 z-[1050] flex flex-col items-end gap-3.5"
    >
      <div className="flex flex-col items-end gap-3 px-2 py-3 rounded-2xl bg-slate-950/80 border border-slate-800/80 backdrop-blur-md shadow-2xl">
        {SECTIONS.map((sec) => {
          const isActive = activeSection === sec.id
          return (
            <button
              key={sec.id}
              type="button"
              onClick={() => onNavigate(sec.id)}
              className="group flex items-center gap-2.5 cursor-pointer focus:outline-none"
              title={`Lompat ke ${sec.label}`}
            >
              <span
                className={`hidden sm:inline-block px-2 py-0.5 rounded-md font-mono text-[10px] font-semibold border transition-all duration-200 ${
                  isActive
                    ? 'opacity-100 translate-x-0 bg-sky-500/15 text-sky-300 border-sky-400/40'
                    : 'opacity-0 translate-x-2 pointer-events-none group-hover:opacity-100 group-hover:translate-x-0 bg-slate-900/95 text-slate-300 border-slate-700'
                }`}
              >
                {sec.label}
              </span>
              <span
                className={`relative flex items-center justify-center w-3 h-3 rounded-full transition-all duration-300 ${
                  isActive
                    ? 'bg-sky-400 scale-110 shadow-[0_0_12px_rgba(56,189,248,0.95)]'
                    : 'bg-slate-700 group-hover:bg-slate-400'
                }`}
              >
                {isActive && (
                  <span className="absolute inset-0 rounded-full bg-sky-400 animate-ping opacity-45" />
                )}
              </span>
            </button>
          )
        })}
      </div>
    </aside>
  )
}
