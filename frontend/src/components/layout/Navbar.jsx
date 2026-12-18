import { ReceiptText } from 'lucide-react'
import NavBrand from './navbar/NavBrand'

const NAV_ITEMS = [
  { id: 'beranda', label: 'Beranda' },
  { id: 'simulasi', label: 'Simulasi' },
  { id: 'metodologi', label: 'Cara Kerja' },
]

export default function Navbar({
  activeSection = 'beranda',
  onNavigate,
  progressPct,
  notesCount = 0,
  isNotesOpen = false,
  onToggleNotes,
}) {
  const activeIndex = Math.max(
    0,
    NAV_ITEMS.findIndex((item) => item.id === activeSection)
  )

  const resolvedProgress =
    typeof progressPct === 'number' && Number.isFinite(progressPct)
      ? Math.min(100, Math.max(0, progressPct))
      : ((activeIndex + 1) / NAV_ITEMS.length) * 100

  const badgeText = notesCount > 99 ? '99+' : String(notesCount)

  return (
    <header className="fixed top-0 inset-x-0 z-[1100] w-full bg-[#0e1013]/85 backdrop-blur-md border-b border-white/10">
      <div className="max-w-6xl mx-auto px-3 sm:px-6 h-14 flex items-center justify-between gap-2 sm:gap-4">
        <NavBrand onNavigateHome={() => onNavigate('beranda')} />

        {/* Editorial Nav Tabs with Sliding Active Underline */}
        <nav
          aria-label="Navigasi Utama"
          className="relative grid grid-cols-3 flex-1 max-w-[210px] sm:max-w-[276px]"
        >
          {NAV_ITEMS.map((item) => {
            const isActive = item.id === activeSection
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onNavigate(item.id)}
                className={`relative py-2 text-[11px] sm:text-[13px] font-medium text-center whitespace-nowrap transition-colors duration-200 cursor-pointer ${
                  isActive ? 'text-zinc-50' : 'text-zinc-400 hover:text-zinc-200'
                }`}
              >
                {item.label}
              </button>
            )
          })}
          <span
            aria-hidden="true"
            className="tab-indicator-ease pointer-events-none absolute bottom-0 left-0 h-[2px] w-1/3 px-2.5 sm:px-4"
            style={{ transform: `translate3d(${activeIndex * 100}%, 0, 0)` }}
          >
            <span className="block h-full w-full rounded-full bg-emerald-500" />
          </span>
        </nav>

        <div className="flex items-center gap-2 shrink-0">
          {onToggleNotes && (
            <button
              type="button"
              onClick={onToggleNotes}
              aria-expanded={isNotesOpen}
              aria-label={`Buka Nota Perjalanan${notesCount > 0 ? ` (${notesCount} tersimpan)` : ''}`}
              className={`inline-flex items-center gap-1.5 px-2.5 sm:px-3 py-1.5 rounded-lg border text-[11px] sm:text-xs font-medium transition-colors cursor-pointer whitespace-nowrap ${
                isNotesOpen
                  ? 'bg-emerald-500/15 border-emerald-500/40 text-emerald-200'
                  : 'bg-[#13161b] hover:bg-[#181c22] border-white/10 text-zinc-200 hover:text-zinc-50'
              }`}
            >
              <ReceiptText className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
              <span>Nota</span>
              {notesCount > 0 && (
                <span className="inline-flex items-center justify-center min-w-[18px] h-[18px] px-1 rounded-full bg-emerald-500/15 border border-emerald-500/30 font-mono text-[10px] font-semibold text-emerald-300 tabular-nums">
                  {badgeText}
                </span>
              )}
            </button>
          )}

          <button
            type="button"
            onClick={() => onNavigate('simulasi')}
            className="hidden md:inline-flex items-center px-3.5 py-1.5 rounded-lg bg-emerald-500/15 hover:bg-emerald-500/25 text-emerald-300 border border-emerald-500/30 text-xs font-medium transition-colors cursor-pointer whitespace-nowrap"
          >
            Coba Rute
          </button>
        </div>
      </div>

      {/* Hairline Scroll Progress Bar */}
      <div
        aria-hidden="true"
        className="absolute bottom-0 left-0 right-0 h-[1px] bg-white/[0.04] overflow-hidden"
      >
        <div
          className="h-full bg-emerald-500/80 transition-[width] duration-300 ease-out"
          style={{ width: `${resolvedProgress}%` }}
        />
      </div>
    </header>
  )
}
