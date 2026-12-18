const SECTIONS = [
  { id: 'beranda', label: 'Beranda' },
  { id: 'simulasi', label: 'Simulasi' },
  { id: 'metodologi', label: 'Cara Kerja' },
]

export default function SideNavRail({ activeSection, onNavigate }) {
  return (
    <aside
      aria-label="Navigasi Cepat Seksi"
      className="hidden xl:flex fixed right-5 top-1/2 -translate-y-1/2 z-[1050] flex-col items-end gap-3"
    >
      {SECTIONS.map((sec) => {
        const isActive = activeSection === sec.id
        return (
          <button
            key={sec.id}
            type="button"
            onClick={() => onNavigate(sec.id)}
            className="group flex items-center gap-2.5 py-0.5 cursor-pointer focus:outline-none"
            title={sec.label}
          >
            <span
              className={`text-[11px] font-medium transition-all duration-200 ${
                isActive
                  ? 'opacity-100 translate-x-0 text-zinc-200'
                  : 'opacity-0 translate-x-1.5 pointer-events-none group-hover:opacity-100 group-hover:translate-x-0 text-zinc-400'
              }`}
            >
              {sec.label}
            </span>
            <span
              className={`block rounded-full transition-all duration-300 ${
                isActive
                  ? 'w-2 h-5 bg-emerald-500'
                  : 'w-1.5 h-1.5 bg-zinc-700 group-hover:bg-zinc-400'
              }`}
            />
          </button>
        )
      })}
    </aside>
  )
}
