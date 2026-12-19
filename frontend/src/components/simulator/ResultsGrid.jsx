import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import {
  Bike,
  BookmarkCheck,
  BookmarkPlus,
  Calendar,
  Car,
  Check,
  ChevronDown,
  ReceiptText,
  TrainFront,
  X,
} from 'lucide-react'
import ScrollReveal from '../three/ScrollReveal'
import TradeOffStage3D from '../three/TradeOffStage3D'
import {
  MODE_ORDER,
  parsePm25,
  safeNum,
} from '../three/tradeOffUtils'
import {
  MODE_LABELS,
  buildTripNotePayload,
  computeEstimatedArrival,
  formatTripDuration,
  normalizeTimeHHMM,
} from '../../hooks/useTripNotes'
import {
  formatShortDateID,
  getDayTypeForDate,
  getTodayDateISO,
  normalizeDateISO,
} from '../../utils/dateUtils'

function ModeIcon({ modeKey, className = 'w-4 h-4' }) {
  if (modeKey === 'krl') return <TrainFront className={className} />
  if (modeKey === 'motorcycle') return <Bike className={className} />
  return <Car className={className} />
}

export default function ResultsGrid({
  results,
  summary,
  selectedRouteId = 0,
  originText = '',
  destText = '',
  originCoords = null,
  destCoords = null,
  plannedDate = null,
  departureTime = '07:30',
  dayType = 'weekday',
  driverSkill = 'pro',
  onSaveNote,
  onOpenNotes,
}) {
  const [pinnedMode, setPinnedMode] = useState(null)
  const [hoveredMode, setHoveredMode] = useState(null)
  const [hoverExpandedMode, setHoverExpandedMode] = useState(null)
  const [savingModeKey, setSavingModeKey] = useState(null)
  const [noteDraft, setNoteDraft] = useState('')
  const [noteDateDraft, setNoteDateDraft] = useState(() =>
    normalizeDateISO(plannedDate) || getTodayDateISO()
  )
  const [justSavedModeKey, setJustSavedModeKey] = useState(null)
  const hoverTimerRef = useRef(null)
  const savedTimerRef = useRef(null)
  const noteInputRef = useRef(null)
  const rowRefs = useRef({})
  const indicatorRef = useRef(null)

  const resolvedPlannedDate =
    normalizeDateISO(plannedDate) ||
    normalizeDateISO(summary?.planned_date) ||
    getTodayDateISO()

  useEffect(() => {
    return () => {
      if (hoverTimerRef.current) clearTimeout(hoverTimerRef.current)
      if (savedTimerRef.current) clearTimeout(savedTimerRef.current)
    }
  }, [])

  useEffect(() => {
    if (!savingModeKey) return undefined
    const rafId = window.requestAnimationFrame(() => {
      noteInputRef.current?.focus()
    })
    return () => window.cancelAnimationFrame(rafId)
  }, [savingModeKey])

  const orderedResults = useMemo(() => {
    if (!results || !Array.isArray(results) || results.length === 0) return []
    const map = new Map(results.map((item) => [item.key, item]))
    const ordered = MODE_ORDER.map((k) => map.get(k)).filter(Boolean)
    return ordered.length > 0 ? ordered : results
  }, [results])

  const hasResults = orderedResults.length > 0
  const winnerOption = orderedResults.find((opt) => opt.recommended) || orderedResults[0]
  const expandedMode = pinnedMode || hoverExpandedMode
  const activeSlideKey = hoveredMode || expandedMode || winnerOption?.key || MODE_ORDER[0]

  const syncSlideIndicator = useCallback((targetKey) => {
    const indicator = indicatorRef.current
    const rowEl = rowRefs.current[targetKey]
    if (!indicator || !rowEl) return
    const topPos = rowEl.offsetTop + 18
    indicator.style.transform = `translate3d(0, ${topPos}px, 0)`
    indicator.style.opacity = '1'
  }, [])

  useEffect(() => {
    if (!hasResults) return undefined
    const rafId = window.requestAnimationFrame(() => {
      syncSlideIndicator(activeSlideKey)
    })
    return () => window.cancelAnimationFrame(rafId)
  }, [hasResults, activeSlideKey, expandedMode, orderedResults, syncSlideIndicator])

  if (!hasResults) return null

  const formatDuration = (totalMinutes) => {
    const rounded = Math.max(0, Math.round(safeNum(totalMinutes, 0)))
    if (rounded < 60) return `${rounded} mnt`
    const hours = Math.floor(rounded / 60)
    const minutes = rounded % 60
    return minutes > 0 ? `${hours}j ${minutes}m` : `${hours} jam`
  }

  const selectedOption = orderedResults.find((opt) => opt.is_selected) || orderedResults[0]

  const maxCo2 = Math.max(...orderedResults.map((o) => safeNum(o.co2_grams, 0)), 1)
  const maxPm25 = Math.max(...orderedResults.map((o) => parsePm25(o.aqi_risk)), 1)

  const headerDateLabel = formatShortDateID(resolvedPlannedDate, { includeWeekday: true })

  const handleRowMouseEnter = (key) => {
    setHoveredMode(key)
    syncSlideIndicator(key)
    if (pinnedMode) return
    if (hoverTimerRef.current) clearTimeout(hoverTimerRef.current)
    hoverTimerRef.current = setTimeout(() => {
      setHoverExpandedMode(key)
    }, 180)
  }

  const handleRowMouseLeave = () => {
    setHoveredMode(null)
    if (hoverTimerRef.current) {
      clearTimeout(hoverTimerRef.current)
      hoverTimerRef.current = null
    }
    if (!pinnedMode) {
      setHoverExpandedMode(null)
    }
  }

  const handleToggleRow = (key) => {
    if (hoverTimerRef.current) {
      clearTimeout(hoverTimerRef.current)
      hoverTimerRef.current = null
    }
    setHoverExpandedMode(null)
    setPinnedMode((prev) => (prev === key ? null : key))
  }

  const handleToggleSaveForm = (modeKey) => {
    setSavingModeKey((prev) => {
      if (prev === modeKey) {
        setNoteDraft('')
        return null
      }
      setNoteDraft('')
      setNoteDateDraft(resolvedPlannedDate)
      return modeKey
    })
  }

  const handleSubmitNote = (e, opt) => {
    e.preventDefault()
    if (!onSaveNote || !opt) return

    const finalDate = normalizeDateISO(noteDateDraft) || resolvedPlannedDate
    const finalDayType =
      finalDate !== resolvedPlannedDate ? getDayTypeForDate(finalDate) : dayType

    const payload = buildTripNotePayload({
      option: opt,
      summary,
      results: orderedResults,
      originText,
      destText,
      originCoords,
      destCoords,
      plannedDate: finalDate,
      departureTime,
      dayType: finalDayType,
      driverSkill,
      selectedRouteId,
      userNote: noteDraft,
    })

    onSaveNote(payload)
    setSavingModeKey(null)
    setNoteDraft('')
    setJustSavedModeKey(opt.key)
    if (savedTimerRef.current) clearTimeout(savedTimerRef.current)
    savedTimerRef.current = setTimeout(() => {
      setJustSavedModeKey(null)
    }, 5200)
  }

  const getLateTone = (prob) => {
    const p = safeNum(prob, 0)
    if (p < 0.25) {
      return {
        label: 'Rendah',
        summaryLabel: 'Risiko Telat Rendah',
        badge: 'text-emerald-300 bg-emerald-500/10 border-emerald-500/25',
        bar: 'bg-emerald-500',
      }
    }
    if (p < 0.55) {
      return {
        label: 'Sedang',
        summaryLabel: 'Risiko Telat Sedang',
        badge: 'text-amber-300 bg-amber-500/10 border-amber-500/25',
        bar: 'bg-amber-500',
      }
    }
    return {
      label: 'Tinggi',
      summaryLabel: 'Risiko Telat Tinggi',
      badge: 'text-amber-200 bg-amber-500/20 border-amber-400/40',
      bar: 'bg-amber-400',
    }
  }

  return (
    <ScrollReveal variant="card-3d" delay={80}>
      <div className="rounded-xl bg-[#13161b]/95 border border-white/10 overflow-hidden divide-y divide-white/10">
        {/* Unified Comparison Header */}
        <div className="px-4 py-4 sm:px-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h3 className="text-base sm:text-lg font-semibold text-zinc-50 tracking-tight">
                Perbandingan 3 Moda
              </h3>
              {headerDateLabel && (
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-white/[0.04] border border-white/10 font-mono text-[10.5px] text-zinc-300 tabular-nums">
                  <Calendar className="w-3 h-3 text-emerald-400/80" />
                  <span>{headerDateLabel}</span>
                </span>
              )}
            </div>
            <p className="text-xs text-zinc-400 mt-0.5">
              Klik baris untuk melihat detail emisi &amp; kualitas udara.
            </p>
          </div>

          {winnerOption && (
            <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-lg bg-emerald-500/10 border border-emerald-500/30 text-xs text-emerald-300 self-start sm:self-center shrink-0">
              <Check className="w-3.5 h-3.5 text-emerald-400" />
              <span>
                Rekomendasi: <strong className="text-zinc-50 font-semibold">{winnerOption.mode}</strong>
              </span>
            </div>
          )}
        </div>

        {/* Mode Comparison Rows */}
        <div
          className="relative divide-y divide-white/10"
          onMouseLeave={handleRowMouseLeave}
        >
          <span
            ref={indicatorRef}
            aria-hidden="true"
            className="tab-indicator-ease pointer-events-none absolute top-0 left-0 w-[3px] h-9 rounded-r-full bg-emerald-400 z-10 opacity-0"
          />

          {orderedResults.map((opt) => {
            const isWinner = Boolean(opt.recommended)
            const isSelected = Boolean(opt.is_selected)
            const isExpanded = expandedMode === opt.key
            const isSavingThis = savingModeKey === opt.key
            const isJustSaved = justSavedModeKey === opt.key
            const showPrimarySaveBtn = Boolean(onSaveNote) && (isWinner || isSelected)
            const isHighlighted = hoveredMode === opt.key || isExpanded || isSavingThis

            const durVal = safeNum(opt.duration_min, 0)
            const selectedDurVal = safeNum(selectedOption?.duration_min, 0)
            const pLateVal = safeNum(opt.p_late, 0)
            const co2Val = safeNum(opt.co2_grams, 0)
            const pm25Val = parsePm25(opt.aqi_risk)
            const lateTone = getLateTone(pLateVal)
            const depHHMM = normalizeTimeHHMM(departureTime || summary?.planned_departure, '07:30')
            const estArrival = computeEstimatedArrival(depHHMM, durVal)
            const shortMode = MODE_LABELS[opt.key]?.short || opt.mode

            const timeDiff = Math.round(durVal - selectedDurVal)
            const diffLabel =
              opt.key === selectedOption.key
                ? `Est. tiba ${estArrival} WIB`
                : timeDiff > 0
                  ? `+${timeDiff} mnt • Tiba ${estArrival}`
                  : timeDiff < 0
                    ? `Hemat ${Math.abs(timeDiff)} mnt • Tiba ${estArrival}`
                    : `Waktu setara • Tiba ${estArrival}`

            const co2Text =
              co2Val > 1000 ? `${(co2Val / 1000).toFixed(2)} kg` : `${Math.round(co2Val)} g`
            const co2Pct = Math.max(6, Math.min(100, (co2Val / maxCo2) * 100))
            const pm25Pct = Math.max(6, Math.min(100, (pm25Val / maxPm25) * 100))
            const latePct = Math.max(4, Math.min(100, pLateVal * 100))

            return (
              <div
                key={opt.key}
                ref={(node) => {
                  rowRefs.current[opt.key] = node
                }}
                onMouseEnter={() => handleRowMouseEnter(opt.key)}
                className={`row-focus-scale relative transition-colors duration-200 ${
                  isWinner ? 'bg-emerald-500/[0.035]' : ''
                } ${isHighlighted && !isWinner ? 'bg-white/[0.025]' : ''}`}
              >
                {/* Surface Summary Row */}
                <div className="px-4 py-4 sm:px-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <button
                    type="button"
                    aria-expanded={isExpanded}
                    onClick={() => handleToggleRow(opt.key)}
                    className="flex-1 min-w-0 text-left flex flex-col sm:flex-row sm:items-center justify-between gap-3 cursor-pointer focus:outline-none"
                  >
                    <div className="flex items-center gap-3.5 min-w-0">
                      <div
                        className={`w-9 h-9 rounded-lg border flex items-center justify-center shrink-0 transition-transform duration-200 ${
                          isHighlighted ? 'scale-[1.07]' : ''
                        } ${
                          isWinner
                            ? 'bg-emerald-500/15 border-emerald-500/35 text-emerald-300'
                            : 'bg-white/[0.03] border-white/10 text-zinc-300'
                        }`}
                      >
                        <ModeIcon modeKey={opt.key} className="w-4 h-4" />
                      </div>

                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="text-sm sm:text-[15px] font-semibold text-zinc-50">
                            {opt.mode}
                          </span>
                          {isWinner && (
                            <span className="px-2 py-0.5 rounded-md bg-emerald-500/15 border border-emerald-500/30 text-emerald-300 text-[10px] font-medium">
                              Terbaik
                            </span>
                          )}
                          {isSelected && (
                            <span className="px-2 py-0.5 rounded-md bg-white/[0.05] border border-white/10 text-zinc-300 text-[10px] font-medium">
                              Pilihan Anda
                            </span>
                          )}
                        </div>
                        <p className="text-xs text-zinc-400 mt-0.5">{diffLabel}</p>
                      </div>
                    </div>

                    {/* Scannable Core Numbers */}
                    <div className="flex items-center justify-between sm:justify-end gap-3.5 sm:gap-5 pl-12 sm:pl-0">
                      <div className="text-left sm:text-right">
                        <span className="block text-[10px] uppercase tracking-wider text-zinc-500">
                          Estimasi
                        </span>
                        <span className="font-mono text-base sm:text-lg font-semibold text-zinc-50 tabular-nums">
                          {formatDuration(durVal)}
                        </span>
                      </div>

                      <div className="text-left sm:text-right">
                        <span className="block text-[10px] uppercase tracking-wider text-zinc-500">
                          Status Tiba
                        </span>
                        <span
                          className={`inline-flex items-center px-2 py-0.5 mt-0.5 rounded-md border text-[11px] font-medium whitespace-nowrap ${lateTone.badge}`}
                        >
                          {lateTone.summaryLabel}
                        </span>
                      </div>

                      <div className="flex items-center text-zinc-500 shrink-0">
                        <ChevronDown
                          className={`w-4 h-4 transition-transform duration-300 ${
                            isExpanded ? 'rotate-180 text-emerald-400' : 'text-zinc-500'
                          }`}
                        />
                      </div>
                    </div>
                  </button>

                  {/* Save-to-Note Action */}
                  {showPrimarySaveBtn && (
                    <div className="pl-12 sm:pl-2 sm:border-l sm:border-white/[0.08] flex items-center gap-2 shrink-0">
                      {isJustSaved && !isSavingThis ? (
                        <div className="inline-flex items-center gap-1.5">
                          <span className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-emerald-500/12 border border-emerald-500/30 text-emerald-300 text-[11px] font-medium">
                            <BookmarkCheck className="w-3.5 h-3.5" />
                            <span>Tersimpan</span>
                          </span>
                          {onOpenNotes && (
                            <button
                              type="button"
                              onClick={onOpenNotes}
                              className="inline-flex items-center gap-1 px-2 py-1.5 rounded-lg border border-white/10 bg-[#181c22] hover:bg-[#1f242c] text-zinc-200 text-[11px] font-medium transition-colors cursor-pointer"
                            >
                              <ReceiptText className="w-3 h-3 text-emerald-400" />
                              <span>Lihat</span>
                            </button>
                          )}
                        </div>
                      ) : (
                        <button
                          type="button"
                          onClick={() => handleToggleSaveForm(opt.key)}
                          aria-expanded={isSavingThis}
                          className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border text-[11px] font-medium transition-colors cursor-pointer whitespace-nowrap ${
                            isSavingThis
                              ? 'bg-emerald-500/15 border-emerald-500/40 text-emerald-200'
                              : isWinner
                                ? 'bg-emerald-500/[0.08] hover:bg-emerald-500/15 border-emerald-500/25 text-emerald-300'
                                : 'bg-white/[0.03] hover:bg-white/[0.07] border-white/10 text-zinc-300 hover:text-zinc-100'
                          }`}
                        >
                          <BookmarkPlus className="w-3.5 h-3.5 shrink-0" />
                          <span>Simpan ke Nota</span>
                        </button>
                      )}
                    </div>
                  )}
                </div>

                {/* Compact Inline Mini-Form for Trip Notes (with editable Tanggal Perjalanan) */}
                <div className="disclosure-grid" data-open={isSavingThis ? 'true' : 'false'}>
                  <div className="disclosure-inner">
                    <form
                      onSubmit={(e) => handleSubmitNote(e, opt)}
                      onKeyDown={(e) => {
                        if (e.key === 'Escape') {
                          e.stopPropagation()
                          setSavingModeKey(null)
                          setNoteDraft('')
                        }
                      }}
                      className="mx-4 mb-4 sm:mx-5 rounded-lg bg-[#0e1013] border border-dashed border-emerald-500/30 p-3 sm:p-3.5 space-y-2.5"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2 text-[11px]">
                        <div className="flex flex-wrap items-center gap-x-2 gap-y-1 font-mono text-zinc-300">
                          <span className="inline-flex items-center gap-1 text-emerald-400 font-semibold">
                            <ReceiptText className="w-3 h-3" />
                            NOTA {shortMode.toUpperCase()}
                          </span>
                          <span className="text-zinc-600">&bull;</span>
                          <span className="tabular-nums">
                            {depHHMM} &rarr; {estArrival} WIB
                          </span>
                          <span className="text-zinc-600">&bull;</span>
                          <span className="tabular-nums text-zinc-400">
                            {formatTripDuration(durVal)}
                          </span>
                          <span className="text-zinc-600">&bull;</span>
                          <span
                            className={`tabular-nums ${
                              lateTone.label === 'Rendah' ? 'text-emerald-300' : 'text-amber-300'
                            }`}
                          >
                            {lateTone.summaryLabel}
                          </span>
                        </div>

                        <button
                          type="button"
                          onClick={() => {
                            setSavingModeKey(null)
                            setNoteDraft('')
                          }}
                          className="text-zinc-500 hover:text-zinc-200 transition-colors cursor-pointer"
                          aria-label="Tutup form nota"
                        >
                          <X className="w-3.5 h-3.5" />
                        </button>
                      </div>

                      <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2">
                        {/* Editable Tanggal Perjalanan before saving */}
                        <div className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-md bg-[#13161b] border border-white/10 focus-within:border-emerald-500/45 shrink-0">
                          <Calendar className="w-3.5 h-3.5 text-emerald-400/80 shrink-0" />
                          <label htmlFor={`note-date-${opt.key}`} className="sr-only">
                            Tanggal Perjalanan Nota
                          </label>
                          <input
                            id={`note-date-${opt.key}`}
                            type="date"
                            value={noteDateDraft}
                            onChange={(e) => setNoteDateDraft(e.target.value)}
                            className="bg-transparent font-mono text-xs text-zinc-100 tabular-nums focus:outline-none cursor-pointer [color-scheme:dark]"
                          />
                        </div>

                        <input
                          ref={isSavingThis ? noteInputRef : undefined}
                          type="text"
                          value={noteDraft}
                          onChange={(e) => setNoteDraft(e.target.value)}
                          maxLength={240}
                          placeholder="Catatan singkat (opsional) — misal: Bawa jas hujan"
                          className="flex-1 min-w-0 px-3 py-1.5 rounded-md bg-[#13161b] border border-white/10 focus:border-emerald-500/45 focus:outline-none text-xs text-zinc-100 placeholder:text-zinc-500"
                        />

                        <div className="flex items-center justify-end gap-1.5 shrink-0">
                          <button
                            type="button"
                            onClick={() => {
                              setSavingModeKey(null)
                              setNoteDraft('')
                            }}
                            className="px-2.5 py-1.5 rounded-md border border-white/10 bg-white/[0.02] hover:bg-white/[0.06] text-xs text-zinc-400 hover:text-zinc-200 transition-colors cursor-pointer"
                          >
                            Batal
                          </button>
                          <button
                            type="submit"
                            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-emerald-500 hover:bg-emerald-400 text-[#0e1013] text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap"
                          >
                            <Check className="w-3.5 h-3.5" />
                            <span>Simpan Nota</span>
                          </button>
                        </div>
                      </div>
                    </form>
                  </div>
                </div>

                {/* Progressive Disclosure Expanded Details */}
                <div className="disclosure-grid" data-open={isExpanded ? 'true' : 'false'}>
                  <div className="disclosure-inner">
                    <div className="px-4 pb-4 sm:px-5 sm:pb-5 pt-1">
                      <div className="rounded-lg bg-[#0e1013] border border-white/[0.08] overflow-hidden divide-y divide-white/[0.08]">
                        <div className="grid grid-cols-1 sm:grid-cols-3 divide-y sm:divide-y-0 sm:divide-x divide-white/[0.08]">
                          <div className="p-3.5 space-y-2">
                            <div className="flex items-center justify-between text-xs">
                              <span className="text-zinc-400">Risiko Telat</span>
                              <span className="font-mono font-medium text-zinc-100 tabular-nums">
                                {Math.round(pLateVal * 100)}% ({lateTone.label})
                              </span>
                            </div>
                            <div className="h-1.5 rounded-full bg-white/[0.06] overflow-hidden">
                              <div
                                className={`h-full rounded-full transition-all duration-500 ${lateTone.bar}`}
                                style={{ width: `${latePct}%` }}
                              />
                            </div>
                          </div>

                          <div className="p-3.5 space-y-2">
                            <div className="flex items-center justify-between text-xs">
                              <span className="text-zinc-400">Emisi CO₂</span>
                              <span className="font-mono font-medium text-zinc-100 tabular-nums">
                                {co2Text}
                              </span>
                            </div>
                            <div className="h-1.5 rounded-full bg-white/[0.06] overflow-hidden">
                              <div
                                className={`h-full rounded-full transition-all duration-500 ${
                                  co2Val === Math.min(...orderedResults.map((o) => safeNum(o.co2_grams, 0)))
                                    ? 'bg-emerald-500'
                                    : 'bg-zinc-500'
                                }`}
                                style={{ width: `${co2Pct}%` }}
                              />
                            </div>
                          </div>

                          <div className="p-3.5 space-y-2">
                            <div className="flex items-center justify-between text-xs">
                              <span className="text-zinc-400">Paparan PM2.5</span>
                              <span className="font-mono font-medium text-zinc-100 tabular-nums">
                                {pm25Val.toFixed(1)} µg/m³
                              </span>
                            </div>
                            <div className="h-1.5 rounded-full bg-white/[0.06] overflow-hidden">
                              <div
                                className={`h-full rounded-full transition-all duration-500 ${
                                  pm25Val === Math.min(...orderedResults.map((o) => parsePm25(o.aqi_risk)))
                                    ? 'bg-emerald-500'
                                    : 'bg-zinc-500'
                                }`}
                                style={{ width: `${pm25Pct}%` }}
                              />
                            </div>
                          </div>
                        </div>

                        <div className="px-3.5 py-2.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs text-zinc-400">
                          <p className="leading-relaxed">
                            {opt.detail || opt.aqi_risk || 'Estimasi sesuai rute dan cuaca jam berangkat.'}
                          </p>
                          {!showPrimarySaveBtn && onSaveNote && (
                            <button
                              type="button"
                              onClick={() => handleToggleSaveForm(opt.key)}
                              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md border border-white/10 bg-white/[0.03] hover:bg-white/[0.07] text-[11px] text-zinc-300 hover:text-zinc-100 transition-colors cursor-pointer whitespace-nowrap self-start sm:self-center shrink-0"
                            >
                              <BookmarkPlus className="w-3 h-3" />
                              <span>{isJustSaved ? 'Tersimpan' : 'Simpan ke Nota'}</span>
                            </button>
                          )}
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            )
          })}
        </div>

        {/* Clean Integrated Metric Visual Comparison Strip */}
        <TradeOffStage3D
          results={orderedResults}
          focusedMode={pinnedMode}
          hoveredMode={hoveredMode}
          onHoverMode={setHoveredMode}
          onSelectMode={handleToggleRow}
        />
      </div>
    </ScrollReveal>
  )
}
