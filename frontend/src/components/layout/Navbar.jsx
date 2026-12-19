import { ReceiptText } from 'lucide-react'
import NavBrand from './navbar/NavBrand'

const DESKTOP_NAV_ITEMS = [
  { id: 'beranda', label: 'Beranda' },
  { id: 'simulasi', label: 'Simulasi' },
  { id: 'hasil', label: 'Hasil' },
  { id: 'evaluasi', label: 'Evaluasi' },
  { id: 'markov', label: 'Markov' },
  { id: 'hmm', label: 'HMM' },
]

const MOBILE_NAV_ITEMS = [
  { id: 'simulasi', label: 'Simulasi' },
  { id: 'hasil', label: 'Hasil' },
  { id: 'evaluasi', label: 'Model' },
]

export default function Navbar({
  activeSection = 'beranda',
  onNavigate,
  progressPct = 0,
  notesCount = 0,
  isNotesOpen = false,
  onToggleNotes,
}) {
  const desktopActiveIdx = Math.max(
    0,
    DESKTOP_NAV_ITEMS.findIndex((item) => item.id === activeSection)
  )

  const resolvedProgress =
    typeof progressPct === 'number' && Number.isFinite(progressPct)
      ? Math.min(100, Math.max(0, progressPct))
      : 0

  const badgeText = notesCount > 99 ? '99+' : String(notesCount)

  return (
    <header className="fixed top-0 inset-x-0 z-[1100] w-full bg-[#0e1013]/88 backdrop-blur-md border-b border-white/10">
      <div className="max-w-6xl mx-auto px-3 sm:px-6 h-14 flex items-center justify-between gap-2 sm:gap-4">
        <NavBrand onNavigateHome={() => onNavigate('beranda')} />

        {/* Desktop & Tablet Anchor Navigation (6 Storytelling Sections) */}
        <nav
          aria-label="Navigasi Section"
          className="hidden md:grid relative grid-cols-6 flex-1 max-w-[490px]"
        >
          {DESKTOP_NAV_ITEMS.map((item) => {
            const isActive = item.id === activeSection
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onNavigate(item.id)}
                className={`relative py-2 text-xs lg:text-[13px] font-medium text-center whitespace-nowrap transition-colors duration-200 cursor-pointer ${
                  isActive ? 'text-zinc-50' : 'text-zinc-400 hover:text-zinc-200'
                }`}
              >
                {item.label}
              </button>
            )
          })}
          <span
            aria-hidden="true"
            className="tab-indicator-ease pointer-events-none absolute bottom-0 left-0 h-[2px] w-1/6 px-2"
            style={{ transform: `translate3d(${desktopActiveIdx * 100}%, 0, 0)` }}
          >
            <span className="block h-full w-full rounded-full bg-emerald-500" />
          </span>
        </nav>

        {/* Compact Mobile Navigation (Overflow-Safe at 375px) */}
        <nav
          aria-label="Navigasi Ringkas"
          className="flex md:hidden items-center justify-center gap-1 flex-1 min-w-0"
        >
          {MOBILE_NAV_ITEMS.map((item) => {
            const isActive =
              item.id === activeSection ||
              (item.id === 'evaluasi' &&
                (activeSection === 'markov' || activeSection === 'hmm'))
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onNavigate(item.id)}
                className={`px-2 py-1.5 rounded-md text-[11px] font-medium whitespace-nowrap transition-colors cursor-pointer ${
                  isActive
                    ? 'text-emerald-300 bg-emerald-500/10'
                    : 'text-zinc-400 hover:text-zinc-200'
                }`}
              >
                {item.label}
              </button>
            )
          })}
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
            className="hidden lg:inline-flex items-center px-3.5 py-1.5 rounded-lg bg-emerald-500/15 hover:bg-emerald-500/25 text-emerald-300 border border-emerald-500/30 text-xs font-medium transition-colors cursor-pointer whitespace-nowrap"
          >
            Coba Rute
          </button>
        </div>
      </div>

      {/* 2px Smooth Scroll Progress Hairline */}
      <div
        aria-hidden="true"
        className="absolute bottom-0 left-0 right-0 h-[2px] bg-white/[0.05] overflow-hidden"
      >
        <div
          className="h-full bg-gradient-to-r from-emerald-500/85 via-emerald-400 to-amber-400/75 transition-[width] duration-150 ease-out"
          style={{ width: `${resolvedProgress}%` }}
        />
      </div>
    </header>
  )
}
