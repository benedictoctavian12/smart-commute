import { Navigation } from 'lucide-react'

export default function NavBrand({ onNavigateHome }) {
  return (
    <button
      type="button"
      onClick={onNavigateHome}
      aria-label="SmartCommute Beranda"
      className="flex items-center gap-2 cursor-pointer group select-none text-left focus:outline-none shrink-0"
    >
      <div className="w-8 h-8 rounded-lg bg-emerald-500/10 border border-emerald-500/25 flex items-center justify-center text-emerald-400 transition-transform duration-200 group-hover:scale-105 shrink-0">
        <Navigation className="w-4 h-4" />
      </div>
      <div className="hidden sm:block leading-tight">
        <span className="block text-sm font-semibold text-zinc-100 tracking-tight">
          SmartCommute
        </span>
        <span className="hidden lg:block text-[10.5px] text-zinc-500">
          Perencana Komuter Multimoda
        </span>
      </div>
    </button>
  )
}
