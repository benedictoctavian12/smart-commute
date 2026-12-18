const NAV_ITEMS = [
  { id: 'beranda', label: 'Beranda' },
  { id: 'simulasi', label: 'Simulasi Rute' },
  { id: 'metodologi', label: 'Metodologi AI' },
]

export default function NavLinks({ activeSection, onNavigate, compact = false }) {
  return (
    <nav
      aria-label="Navigasi Seksi"
      className={`flex items-center gap-1 bg-slate-900/80 border border-slate-800/90 p-1 rounded-2xl shadow-inner backdrop-blur-md ${
        compact ? 'w-full justify-between' : ''
      }`}
    >
      {NAV_ITEMS.map((item) => {
        const active = activeSection === item.id
        return (
          <button
            key={item.id}
            type="button"
            onClick={() => onNavigate(item.id)}
            className={`relative flex items-center justify-center gap-1.5 rounded-xl font-medium transition-all cursor-pointer ${
              compact ? 'flex-1 py-1.5 px-2 text-[11px]' : 'px-4 py-1.5 text-xs'
            } ${
              active
                ? 'bg-sky-500/15 text-sky-300 font-semibold shadow-sm border border-sky-400/35'
                : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/60 border border-transparent'
            }`}
          >
            <span
              className={`w-1.5 h-1.5 rounded-full transition-all ${
                active ? 'bg-emerald-400 shadow-[0_0_8px_rgba(52,211,153,0.9)]' : 'bg-transparent'
              }`}
            />
            <span>{item.label}</span>
          </button>
        )
      })}
    </nav>
  )
}
