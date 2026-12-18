import { useEffect, useRef, useState } from 'react'
import {
  ArrowRight,
  Bike,
  Car,
  Check,
  ChevronDown,
  CloudSun,
  Copy,
  MapPin,
  ReceiptText,
  StickyNote,
  TrainFront,
  Trash2,
  X,
} from 'lucide-react'
import {
  formatTripDuration,
  formatTripNoteCopyText,
  getLateRiskMeta,
} from '../../hooks/useTripNotes'

function ModeIcon({ modeKey, className = 'w-3.5 h-3.5' }) {
  if (modeKey === 'krl') return <TrainFront className={className} />
  if (modeKey === 'motorcycle') return <Bike className={className} />
  return <Car className={className} />
}

function formatSavedStamp(isoString) {
  if (!isoString) return ''
  try {
    const dt = new Date(isoString)
    if (Number.isNaN(dt.getTime())) return ''
    return new Intl.DateTimeFormat('id-ID', {
      day: '2-digit',
      month: 'short',
      hour: '2-digit',
      minute: '2-digit',
      hour12: false,
    }).format(dt)
  } catch {
    return ''
  }
}

async function copyTextToClipboard(text) {
  if (typeof navigator !== 'undefined' && navigator.clipboard?.writeText) {
    try {
      await navigator.clipboard.writeText(text)
      return true
    } catch {
      // Fall back to textarea copy below
    }
  }
  if (typeof document === 'undefined') return false
  try {
    const textarea = document.createElement('textarea')
    textarea.value = text
    textarea.setAttribute('readonly', '')
    textarea.style.position = 'fixed'
    textarea.style.opacity = '0'
    document.body.appendChild(textarea)
    textarea.select()
    const ok = document.execCommand('copy')
    document.body.removeChild(textarea)
    return ok
  } catch {
    return false
  }
}

function TripNoteTicket({
  note,
  isExpanded,
  onMouseEnter,
  onMouseLeave,
  onToggleExpand,
  onShowOnMap,
  onDelete,
}) {
  const [copied, setCopied] = useState(false)
  const copyTimerRef = useRef(null)

  useEffect(() => {
    return () => {
      if (copyTimerRef.current) clearTimeout(copyTimerRef.current)
    }
  }, [])

  const lateMeta = getLateRiskMeta(note.pLate)
  const riskBadgeClass =
    lateMeta.tone === 'emerald'
      ? 'bg-emerald-500/12 border-emerald-500/30 text-emerald-300'
      : 'bg-amber-500/12 border-amber-500/30 text-amber-300'
  const riskDotClass = lateMeta.tone === 'emerald' ? 'bg-emerald-400' : 'bg-amber-400'
  const savedStamp = formatSavedStamp(note.createdAt)

  const handleCopy = async (e) => {
    e.stopPropagation()
    const text = formatTripNoteCopyText(note)
    const ok = await copyTextToClipboard(text)
    if (ok) {
      setCopied(true)
      if (copyTimerRef.current) clearTimeout(copyTimerRef.current)
      copyTimerRef.current = setTimeout(() => setCopied(false), 2000)
    }
  }

  return (
    <article
      onMouseEnter={onMouseEnter}
      onMouseLeave={onMouseLeave}
      className={`group relative rounded-xl bg-[#13161b] border transition-colors duration-200 ${
        isExpanded
          ? 'border-emerald-500/35 bg-[#151920]'
          : 'border-white/10 hover:border-white/20'
      }`}
    >
      {/* Core Resting Summary (Asal -> Tujuan, Moda, Jam Berangkat, Risk Badge) */}
      <button
        type="button"
        onClick={onToggleExpand}
        aria-expanded={isExpanded}
        className="w-full text-left px-3.5 pt-3 pb-3 cursor-pointer focus:outline-none"
      >
        {/* Top Meta Strip */}
        <div className="flex items-center justify-between gap-2 mb-2.5">
          <div className="flex items-center gap-1.5 min-w-0">
            <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-md bg-white/[0.04] border border-white/10 text-[11px] font-medium text-zinc-200 shrink-0">
              <ModeIcon modeKey={note.modeKey} className="w-3 h-3 text-emerald-400" />
              <span>{note.modeShort || note.modeName}</span>
            </span>

            <span
              className={`inline-flex items-center gap-1 px-1.5 py-0.5 rounded-md border font-mono text-[10px] font-medium tabular-nums shrink-0 ${riskBadgeClass}`}
            >
              <span className={`w-1.5 h-1.5 rounded-full ${riskDotClass}`} />
              <span>{lateMeta.pct}%</span>
              <span>{lateMeta.level}</span>
            </span>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            <span className="font-mono text-xs font-semibold text-zinc-100 tabular-nums tracking-tight">
              {note.departureTime}
              <span className="text-[10px] font-normal text-zinc-500 ml-1">WIB</span>
            </span>
            <ChevronDown
              className={`w-3.5 h-3.5 transition-transform duration-300 ${
                isExpanded ? 'rotate-180 text-emerald-400' : 'text-zinc-500 group-hover:text-zinc-300'
              }`}
            />
          </div>
        </div>

        {/* Route Corridor (Asal -> Tujuan) */}
        <div className="flex items-center gap-1.5 text-xs font-medium text-zinc-100 leading-snug">
          <span className="truncate max-w-[44%]" title={note.originText}>
            {note.originText}
          </span>
          <ArrowRight className="w-3.5 h-3.5 text-emerald-400/80 shrink-0" />
          <span className="truncate flex-1 min-w-0" title={note.destText}>
            {note.destText}
          </span>
        </div>
      </button>

      {/* Progressive Disclosure Ticket Detail (Hover / Click) */}
      <div className="disclosure-grid" data-open={isExpanded ? 'true' : 'false'}>
        <div className="disclosure-inner">
          {/* Dashed Ticket Perforation Line with Subtle Side Notches */}
          <div className="relative px-3.5">
            <div className="border-t border-dashed border-white/15" />
            <span
              aria-hidden="true"
              className="pointer-events-none absolute -left-[6px] top-1/2 -translate-y-1/2 w-2.5 h-2.5 rounded-full bg-[#0e1013] border-r border-white/15"
            />
            <span
              aria-hidden="true"
              className="pointer-events-none absolute -right-[6px] top-1/2 -translate-y-1/2 w-2.5 h-2.5 rounded-full bg-[#0e1013] border-l border-white/15"
            />
          </div>

          <div className="px-3.5 pt-3 pb-3.5 space-y-3">
            {/* Monospace Time & Duration Receipt Strip */}
            <div className="grid grid-cols-3 gap-2 rounded-lg bg-[#0e1013] border border-white/[0.07] px-2.5 py-2">
              <div>
                <span className="block font-mono text-[9px] uppercase tracking-wider text-zinc-500">
                  Berangkat
                </span>
                <span className="font-mono text-xs font-semibold text-zinc-100 tabular-nums">
                  {note.departureTime}
                </span>
              </div>
              <div className="border-l border-dashed border-white/10 pl-2">
                <span className="block font-mono text-[9px] uppercase tracking-wider text-zinc-500">
                  Est. Tiba
                </span>
                <span className="font-mono text-xs font-semibold text-emerald-300 tabular-nums">
                  {note.estimatedArrival || '--:--'}
                </span>
              </div>
              <div className="border-l border-dashed border-white/10 pl-2">
                <span className="block font-mono text-[9px] uppercase tracking-wider text-zinc-500">
                  Durasi
                </span>
                <span className="font-mono text-xs font-semibold text-zinc-100 tabular-nums">
                  {formatTripDuration(note.durationMin)}
                </span>
              </div>
            </div>

            {/* Key Receipt Lines: Risiko Telat + Cuaca/PM2.5 */}
            <div className="space-y-1.5 text-[11px]">
              <div className="flex items-center justify-between gap-2">
                <span className="text-zinc-500">Risiko Telat</span>
                <span
                  className={`font-mono font-medium tabular-nums ${
                    lateMeta.tone === 'emerald' ? 'text-emerald-300' : 'text-amber-300'
                  }`}
                >
                  {note.lateRiskSummary || lateMeta.summary}
                </span>
              </div>

              <div className="flex items-start justify-between gap-3">
                <span className="inline-flex items-center gap-1 text-zinc-500 shrink-0">
                  <CloudSun className="w-3 h-3" />
                  <span>Cuaca / PM2.5</span>
                </span>
                <span className="text-right text-zinc-300 leading-snug">
                  {note.weatherPm25Summary || note.weatherCondition || '—'}
                </span>
              </div>

              {note.distanceKm != null && (
                <div className="flex items-center justify-between gap-2">
                  <span className="text-zinc-500">Jarak Koridor</span>
                  <span className="font-mono text-zinc-300 tabular-nums">
                    {note.distanceKm} km
                  </span>
                </div>
              )}
            </div>

            {/* Optional User Memo */}
            {note.userNote && (
              <div className="rounded-lg bg-[#0e1013] border border-white/[0.08] px-2.5 py-2 flex items-start gap-2">
                <StickyNote className="w-3.5 h-3.5 text-amber-400/80 shrink-0 mt-0.5" />
                <p className="text-[11px] text-zinc-300 leading-relaxed break-words">
                  {note.userNote}
                </p>
              </div>
            )}

            {/* Dashed Separator + Action Buttons */}
            <div className="pt-2.5 border-t border-dashed border-white/10 space-y-2">
              <div className="flex flex-wrap items-center gap-1.5">
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation()
                    onShowOnMap?.(note)
                  }}
                  className="flex-1 inline-flex items-center justify-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-emerald-500/15 hover:bg-emerald-500/25 border border-emerald-500/30 text-emerald-300 text-[11px] font-medium transition-colors cursor-pointer whitespace-nowrap"
                >
                  <MapPin className="w-3.5 h-3.5 shrink-0" />
                  <span>Tampilkan di Peta</span>
                </button>

                <button
                  type="button"
                  onClick={handleCopy}
                  className={`inline-flex items-center justify-center gap-1.5 px-2.5 py-1.5 rounded-lg border text-[11px] font-medium transition-colors cursor-pointer whitespace-nowrap ${
                    copied
                      ? 'bg-emerald-500/12 border-emerald-500/30 text-emerald-300'
                      : 'bg-white/[0.03] hover:bg-white/[0.07] border-white/10 text-zinc-300 hover:text-zinc-100'
                  }`}
                >
                  {copied ? (
                    <>
                      <Check className="w-3.5 h-3.5 shrink-0" />
                      <span>Tersalin</span>
                    </>
                  ) : (
                    <>
                      <Copy className="w-3.5 h-3.5 shrink-0" />
                      <span>Salin Ringkasan</span>
                    </>
                  )}
                </button>

                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation()
                    onDelete?.(note.id)
                  }}
                  aria-label="Hapus nota perjalanan"
                  title="Hapus nota"
                  className="inline-flex items-center justify-center p-1.5 rounded-lg bg-white/[0.02] hover:bg-amber-500/12 border border-white/10 hover:border-amber-500/30 text-zinc-400 hover:text-amber-300 transition-colors cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>

              {savedStamp && (
                <p className="font-mono text-[10px] text-zinc-500 text-right tabular-nums">
                  Disimpan {savedStamp}
                </p>
              )}
            </div>
          </div>
        </div>
      </div>
    </article>
  )
}

export default function TripNotesDrawer({
  isOpen,
  onClose,
  notes = [],
  onShowOnMap,
  onDeleteNote,
  onGoToSimulator,
}) {
  const [pinnedId, setPinnedId] = useState(null)
  const [hoveredId, setHoveredId] = useState(null)
  const hoverTimerRef = useRef(null)

  useEffect(() => {
    return () => {
      if (hoverTimerRef.current) clearTimeout(hoverTimerRef.current)
    }
  }, [])

  useEffect(() => {
    if (!isOpen) return undefined
    const handleKeyDown = (e) => {
      if (e.key === 'Escape') {
        e.stopPropagation()
        onClose?.()
      }
    }
    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [isOpen, onClose])

  const handleCardMouseEnter = (id) => {
    if (hoverTimerRef.current) clearTimeout(hoverTimerRef.current)
    hoverTimerRef.current = setTimeout(() => {
      setHoveredId(id)
    }, 150)
  }

  const handleCardMouseLeave = () => {
    if (hoverTimerRef.current) {
      clearTimeout(hoverTimerRef.current)
      hoverTimerRef.current = null
    }
    setHoveredId(null)
  }

  const handleTogglePin = (id) => {
    if (hoverTimerRef.current) {
      clearTimeout(hoverTimerRef.current)
      hoverTimerRef.current = null
    }
    setHoveredId(null)
    setPinnedId((prev) => (prev === id ? null : id))
  }

  return (
    <div
      data-no-card-swap="true"
      aria-hidden={!isOpen}
      className={`fixed inset-0 z-[1200] transition-opacity duration-250 ${
        isOpen ? 'opacity-100 pointer-events-auto' : 'opacity-0 pointer-events-none'
      }`}
    >
      {/* Subtle Charcoal Backdrop */}
      <div
        onClick={onClose}
        className="absolute inset-0 bg-black/60 backdrop-blur-[2px]"
      />

      {/* Slide-Over Panel */}
      <aside
        role="dialog"
        aria-modal="true"
        aria-label="Nota Perjalanan"
        className={`absolute top-0 right-0 h-full w-full max-w-[420px] bg-[#0e1013] border-l border-white/10 shadow-2xl flex flex-col transition-transform duration-300 ease-out ${
          isOpen ? 'translate-x-0' : 'translate-x-full'
        }`}
      >
        {/* Drawer Header */}
        <div className="px-5 py-4 border-b border-white/10 bg-[#101318] flex items-center justify-between gap-3 shrink-0">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-8 h-8 rounded-lg bg-emerald-500/10 border border-emerald-500/25 flex items-center justify-center text-emerald-400 shrink-0">
              <ReceiptText className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <h2 className="text-sm font-semibold text-zinc-50 tracking-tight">
                  Nota Perjalanan
                </h2>
                {notes.length > 0 && (
                  <span className="px-1.5 py-0.5 rounded-md bg-emerald-500/12 border border-emerald-500/25 font-mono text-[10px] font-medium text-emerald-300 tabular-nums">
                    {notes.length}
                  </span>
                )}
              </div>
              <p className="text-[11px] text-zinc-500 truncate">
                Arahkan kursor atau klik struk untuk melihat rincian
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup panel Nota Perjalanan"
            className="p-1.5 rounded-lg bg-white/[0.03] hover:bg-white/[0.08] border border-white/10 text-zinc-400 hover:text-zinc-100 transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Drawer Body */}
        <div className="flex-1 overflow-y-auto px-4 py-4 space-y-3">
          {notes.length === 0 ? (
            /* Clean Ticket-Styled Empty State */
            <div className="h-full min-h-[320px] flex flex-col items-center justify-center text-center px-4">
              <div className="w-full max-w-[300px] rounded-xl bg-[#13161b]/80 border border-dashed border-white/15 px-5 py-7 space-y-3">
                <div className="mx-auto w-10 h-10 rounded-lg bg-white/[0.03] border border-white/10 flex items-center justify-center text-zinc-400">
                  <ReceiptText className="w-5 h-5" />
                </div>
                <div className="space-y-1">
                  <p className="text-sm font-semibold text-zinc-100">
                    Belum ada nota tersimpan
                  </p>
                  <p className="text-xs text-zinc-400 leading-relaxed">
                    Jalankan analisis rute di Simulasi, lalu klik{' '}
                    <span className="text-zinc-200 font-medium">Simpan ke Nota</span> pada moda
                    pilihan untuk menyimpan struk rencana perjalanan Anda.
                  </p>
                </div>
                <div className="pt-2 border-t border-dashed border-white/10">
                  <button
                    type="button"
                    onClick={() => {
                      onClose?.()
                      onGoToSimulator?.()
                    }}
                    className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-emerald-500/15 hover:bg-emerald-500/25 border border-emerald-500/30 text-emerald-300 text-xs font-medium transition-colors cursor-pointer"
                  >
                    <span>Buka Simulasi</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            </div>
          ) : (
            notes.map((note) => {
              const isExpanded = pinnedId === note.id || (!pinnedId && hoveredId === note.id)
              return (
                <TripNoteTicket
                  key={note.id}
                  note={note}
                  isExpanded={isExpanded}
                  onMouseEnter={() => handleCardMouseEnter(note.id)}
                  onMouseLeave={handleCardMouseLeave}
                  onToggleExpand={() => handleTogglePin(note.id)}
                  onShowOnMap={(selectedNote) => {
                    setPinnedId(null)
                    setHoveredId(null)
                    onShowOnMap?.(selectedNote)
                  }}
                  onDelete={(noteId) => {
                    if (pinnedId === noteId) setPinnedId(null)
                    if (hoveredId === noteId) setHoveredId(null)
                    onDeleteNote?.(noteId)
                  }}
                />
              )
            })
          )}
        </div>

        {/* Quiet Footer */}
        <div className="px-5 py-3 border-t border-white/10 bg-[#101318] flex items-center justify-between text-[11px] text-zinc-500 shrink-0">
          <span>Tersimpan lokal di browser ini</span>
          <span className="font-mono tabular-nums text-zinc-400">
            {notes.length} nota
          </span>
        </div>
      </aside>
    </div>
  )
}
