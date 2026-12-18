import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import {
  ArrowRight,
  Bike,
  BookmarkCheck,
  BookmarkPlus,
  Car,
  Check,
  ChevronDown,
  ReceiptText,
  Sparkles,
  TrainFront,
  X,
} from 'lucide-react'
import ScrollReveal from '../three/ScrollReveal'
import TradeOffStage3D from '../three/TradeOffStage3D'
import {
  MODE_ORDER,
  computeDssPenalty,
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

const PREVIEW_MODES = [
  {
    key: 'krl',
    mode: 'KRL / Transit Rel',
    summary: 'Koridor rel terjadwal dengan kestabilan waktu tinggi & jejak emisi CO₂ rendah.',
    metricsHint: 'Emisi terendah • Stasiun terdekat',
  },
  {
    key: 'motorcycle',
    mode: 'Sepeda Motor',
    summary: 'Fleksibel saat kepadatan puncak, namun lebih sensitif terhadap hujan & PM2.5.',
    metricsHint: 'Responsif di kemacetan • Terpapar udara luar',
  },
  {
    key: 'car',
    mode: 'Mobil Pribadi',
    summary: 'Kabin tertutup dari hujan & polusi, tetapi rentan penundaan di jam sibuk.',
    metricsHint: 'Kenyamanan kabin • Sensitif bottleneck jalan',
  },
]

function ModeIcon({ modeKey, className = 'w-4 h-4' }) {
  if (modeKey === 'krl') return <TrainFront className={className} />
  if (modeKey === 'motorcycle') return <Bike className={className} />
  return <Car className={className} />
}

export default function ResultsGrid({
  results,
  summary,
  selectedMode = 'motorcycle',
  routesPreview = [],
  selectedRouteId = 0,
  originText = '',
  destText = '',
  originCoords = null,
  destCoords = null,
  departureTime = '07:30',
  targetArrivalTime = '09:00',
  dayType = 'weekday',
  driverSkill = 'pro',
  onAnalyze,
  onSaveNote,
  onOpenNotes,
  loading = false,
}) {
  const [pinnedMode, setPinnedMode] = useState(null)
  const [hoveredMode, setHoveredMode] = useState(null)
  const [hoverExpandedMode, setHoverExpandedMode] = useState(null)
  const [previewHovered, setPreviewHovered] = useState(null)
  const [savingModeKey, setSavingModeKey] = useState(null)
  const [noteDraft, setNoteDraft] = useState('')
  const [justSavedModeKey, setJustSavedModeKey] = useState(null)
  const hoverTimerRef = useRef(null)
  const savedTimerRef = useRef(null)
  const noteInputRef = useRef(null)
  const rowRefs = useRef({})
  const indicatorRef = useRef(null)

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

  const isPreview = orderedResults.length === 0
  const activeRoute =
    routesPreview?.find((r) => r.id === selectedRouteId) || routesPreview?.[0] || null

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
    if (isPreview) return undefined
    const rafId = window.requestAnimationFrame(() => {
      syncSlideIndicator(activeSlideKey)
    })
    return () => window.cancelAnimationFrame(rafId)
  }, [isPreview, activeSlideKey, expandedMode, orderedResults, syncSlideIndicator])

  // PREVIEW STATE (Before pressing "Analisis Rute")
  if (isPreview) {
    const activePreviewKey = previewHovered || selectedMode || 'krl'
    const activePreviewIdx = Math.max(
      0,
      PREVIEW_MODES.findIndex((item) => item.key === activePreviewKey)
    )

    return (
      <ScrollReveal>
        <div className="rounded-xl bg-[#13161b] border border-white/[0.09] overflow-hidden divide-y divide-white/10">
          {/* Preview Comparison Header */}
          <div className="px-4 py-4 sm:px-5 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
            <div>
              <h3 className="text-base sm:text-lg font-semibold text-zinc-50 tracking-tight">
                Perbandingan KRL, Sepeda Motor &amp; Mobil Pribadi
              </h3>
              <p className="text-xs text-zinc-400 mt-0.5">
                Ringkasan struktur perbandingan 3 moda utama untuk koridor yang Anda pilih di peta.
              </p>
            </div>

            <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-lg bg-emerald-500/[0.08] border border-emerald-500/25 text-[11px] text-emerald-200/90 self-start lg:self-center">
              <span className="relative flex h-1.5 w-1.5 shrink-0">
                <span className="animate-live-breath absolute inline-flex h-full w-full rounded-full bg-emerald-400" />
                <span className="relative inline-flex rounded-full h-1.5 w-1.5 bg-emerald-400" />
              </span>
              <span>
                Preview &mdash; hasil lengkap akan terisi otomatis saat Anda menekan Analisis Rute
              </span>
            </div>
          </div>

          {/* 3 Preview Mode Rows with Sliding Accent Bar */}
          <div
            className="relative divide-y divide-white/10"
            onMouseLeave={() => setPreviewHovered(null)}
          >
            {/* Smooth GPU Sliding Left Accent Pill */}
            <div
              aria-hidden="true"
              className="tab-indicator-ease pointer-events-none absolute top-0 left-0 w-[2.5px] h-1/3 py-3 z-10"
              style={{ transform: `translate3d(0, ${activePreviewIdx * 100}%, 0)` }}
            >
              <span className="block w-full h-full rounded-r-full bg-emerald-400/80" />
            </div>

            {PREVIEW_MODES.map((item) => {
              const isSelected = selectedMode === item.key
              const isFocused = activePreviewKey === item.key
              const previewDuration =
                isSelected && activeRoute?.duration_minutes != null
                  ? `±${Math.round(Number(activeRoute.duration_minutes))} mnt`
                  : '— mnt'

              return (
                <div
                  key={item.key}
                  onMouseEnter={() => setPreviewHovered(item.key)}
                  className={`row-focus-scale px-4 py-4 sm:px-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${
                    isFocused ? 'bg-white/[0.025]' : ''
                  }`}
                >
                  <div className="flex items-center gap-3.5 min-w-0">
                    <div
                      className={`w-9 h-9 rounded-lg border flex items-center justify-center shrink-0 transition-transform duration-200 ${
                        isFocused ? 'scale-[1.06]' : ''
                      } ${
                        isSelected
                          ? 'bg-emerald-500/12 border-emerald-500/30 text-emerald-300'
                          : 'bg-white/[0.03] border-white/10 text-zinc-400'
                      }`}
                    >
                      <ModeIcon modeKey={item.key} className="w-4 h-4" />
                    </div>

                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-sm sm:text-[15px] font-semibold text-zinc-100">
                          {item.mode}
                        </span>
                        {isSelected && (
                          <span className="px-2 py-0.5 rounded-md bg-emerald-500/12 border border-emerald-500/25 text-emerald-300 text-[10px] font-medium">
                            Moda Dipilih
                          </span>
                        )}
                      </div>
                      <p className="text-xs text-zinc-500 mt-0.5 leading-relaxed">
                        {item.summary}
                      </p>
                    </div>
                  </div>

                  {/* Preview Metric Slots */}
                  <div className="flex items-center justify-between sm:justify-end gap-5 sm:gap-6 pl-12 sm:pl-0 shrink-0">
                    <div className="text-left sm:text-right">
                      <span className="block text-[10px] uppercase tracking-wider text-zinc-500">
                        Estimasi
                      </span>
                      <span
                        className={`text-sm sm:text-base font-semibold tabular-nums ${
                          isSelected && activeRoute?.duration_minutes != null
                            ? 'text-zinc-200'
                            : 'text-zinc-500'
                        }`}
                      >
                        {previewDuration}
                      </span>
                    </div>

                    <div className="text-left sm:text-right">
                      <span className="block text-[10px] uppercase tracking-wider text-zinc-500">
                        Risiko Telat
                      </span>
                      <span className="inline-flex items-center px-2 py-0.5 mt-0.5 rounded-md border border-white/10 bg-white/[0.03] text-zinc-500 text-xs font-medium tabular-nums">
                        — %
                      </span>
                    </div>

                    <div className="hidden md:block text-right min-w-[72px]">
                      <span className="block text-[10px] uppercase tracking-wider text-zinc-500">
                        CO₂ &amp; PM2.5
                      </span>
                      <span className="text-xs text-zinc-500 tabular-nums">Menunggu</span>
                    </div>
                  </div>
                </div>
              )
            })}
          </div>

          {/* Preview Footer Strip with Quick Action */}
          <div className="px-4 py-3.5 sm:px-5 bg-[#101318] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-center gap-2.5 text-xs text-zinc-400">
              <Sparkles className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
              <span>
                Termasuk grafik perbandingan metrik, penalti DSS, paparan PM2.5, serta rekomendasi moda terbaik.
              </span>
            </div>

            {onAnalyze && (
              <button
                type="button"
                onClick={onAnalyze}
                disabled={loading}
                className="focus-lift self-start sm:self-center inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-emerald-500/15 hover:bg-emerald-500/25 disabled:opacity-50 text-emerald-300 border border-emerald-500/30 text-xs font-medium transition-colors cursor-pointer disabled:cursor-not-allowed whitespace-nowrap"
              >
                {loading ? (
                  <>
                    <span className="w-3 h-3 border-2 border-emerald-300/30 border-t-emerald-300 rounded-full animate-spin" />
                    <span>Menghitung...</span>
                  </>
                ) : (
                  <>
                    <span>Jalankan Analisis Rute</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </>
                )}
              </button>
            )}
          </div>
        </div>
      </ScrollReveal>
    )
  }

  // LIVE ANALYSIS RESULTS STATE
  const formatDuration = (totalMinutes) => {
    const rounded = Math.max(0, Math.round(safeNum(totalMinutes, 0)))
    if (rounded < 60) return `${rounded} menit`
    const hours = Math.floor(rounded / 60)
    const minutes = rounded % 60
    return minutes > 0 ? `${hours} jam ${minutes} mnt` : `${hours} jam`
  }

  const selectedOption = orderedResults.find((opt) => opt.is_selected) || orderedResults[0]

  const maxCo2 = Math.max(...orderedResults.map((o) => safeNum(o.co2_grams, 0)), 1)
  const maxPm25 = Math.max(...orderedResults.map((o) => parsePm25(o.aqi_risk)), 1)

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
      return modeKey
    })
  }

  const handleSubmitNote = (e, opt) => {
    e.preventDefault()
    if (!onSaveNote || !opt) return

    const payload = buildTripNotePayload({
      option: opt,
      summary,
      results: orderedResults,
      originText,
      destText,
      originCoords,
      destCoords,
      departureTime,
      targetArrivalTime,
      dayType,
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
        badge: 'text-emerald-300 bg-emerald-500/10 border-emerald-500/25',
        bar: 'bg-emerald-500',
      }
    }
    if (p < 0.55) {
      return {
        label: 'Sedang',
        badge: 'text-amber-300 bg-amber-500/10 border-amber-500/25',
        bar: 'bg-amber-500',
      }
    }
    return {
      label: 'Tinggi',
      badge: 'text-amber-200 bg-amber-500/20 border-amber-400/40',
      bar: 'bg-amber-400',
    }
  }

  return (
    <ScrollReveal>
      <div className="rounded-xl bg-[#13161b] border border-white/10 overflow-hidden divide-y divide-white/10">
        {/* Unified Comparison Header */}
        <div className="px-4 py-4 sm:px-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h3 className="text-base sm:text-lg font-semibold text-zinc-50 tracking-tight">
              Perbandingan KRL, Sepeda Motor &amp; Mobil Pribadi
            </h3>
            <p className="text-xs text-zinc-400 mt-0.5">
              Klik atau arahkan kursor ke baris moda untuk melihat rincian emisi, kualitas udara, dan risiko terlambat.
            </p>
          </div>

          {winnerOption && (
            <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-lg bg-emerald-500/10 border border-emerald-500/30 text-xs text-emerald-300 self-start sm:self-center shrink-0">
              <Check className="w-3.5 h-3.5 text-emerald-400" />
              <span>
                Rekomendasi utama:{' '}
                <strong className="text-zinc-50 font-semibold">{winnerOption.mode}</strong>
              </span>
            </div>
          )}
        </div>

        {/* Unified Mode Comparison Rows (Progressive Disclosure + Sliding Indicator) */}
        <div
          className="relative divide-y divide-white/10"
          onMouseLeave={handleRowMouseLeave}
        >
          {/* Smooth Sliding Left Indicator Pill */}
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
            const penalty = computeDssPenalty(opt)
            const lateTone = getLateTone(pLateVal)
            const depHHMM = normalizeTimeHHMM(departureTime || summary?.planned_departure, '07:30')
            const estArrival = computeEstimatedArrival(depHHMM, durVal)
            const shortMode = MODE_LABELS[opt.key]?.short || opt.mode

            const timeDiff = Math.round(durVal - selectedDurVal)
            const diffLabel =
              opt.key === selectedOption.key
                ? 'Pilihan Anda saat ini'
                : timeDiff > 0
                  ? `+${timeDiff} mnt lebih lama`
                  : timeDiff < 0
                    ? `${Math.abs(timeDiff)} mnt lebih cepat`
                    : 'Waktu tempuh setara'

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
                              Rekomendasi Utama
                            </span>
                          )}
                          {isSelected && (
                            <span className="px-2 py-0.5 rounded-md bg-white/[0.05] border border-white/10 text-zinc-300 text-[10px] font-medium">
                              Dipilih
                            </span>
                          )}
                        </div>
                        <p className="text-xs text-zinc-500 mt-0.5">{diffLabel}</p>
                      </div>
                    </div>

                    {/* Surface Core Numbers */}
                    <div className="flex items-center justify-between sm:justify-end gap-4 sm:gap-5 pl-12 sm:pl-0">
                      <div className="text-left sm:text-right">
                        <span className="block text-[10px] uppercase tracking-wider text-zinc-500">
                          Estimasi
                        </span>
                        <span className="text-base sm:text-lg font-semibold text-zinc-50 tabular-nums">
                          {formatDuration(durVal)}
                        </span>
                      </div>

                      <div className="text-left sm:text-right">
                        <span className="block text-[10px] uppercase tracking-wider text-zinc-500">
                          Risiko Telat
                        </span>
                        <span
                          className={`inline-flex items-center px-2 py-0.5 mt-0.5 rounded-md border text-xs font-medium tabular-nums ${lateTone.badge}`}
                        >
                          {Math.round(pLateVal * 100)}%
                        </span>
                      </div>

                      <div className="flex items-center gap-1 text-xs text-zinc-500 shrink-0">
                        <span className="hidden lg:inline">
                          {isExpanded ? 'Tutup' : 'Detail'}
                        </span>
                        <ChevronDown
                          className={`w-4 h-4 transition-transform duration-300 ${
                            isExpanded ? 'rotate-180 text-emerald-400' : 'text-zinc-500'
                          }`}
                        />
                      </div>
                    </div>
                  </button>

                  {/* Clean Save-to-Note Action on Selected / Recommended Modes */}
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

                {/* Compact Inline Mini-Form (Receipt Stub Style — No Heavy Modal) */}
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
                          <span className="text-zinc-600">•</span>
                          <span className="tabular-nums">
                            {depHHMM} → {estArrival} WIB
                          </span>
                          <span className="text-zinc-600">•</span>
                          <span className="tabular-nums text-zinc-400">
                            {formatTripDuration(durVal)}
                          </span>
                          <span className="text-zinc-600">•</span>
                          <span
                            className={`tabular-nums ${
                              lateTone.label === 'Rendah' ? 'text-emerald-300' : 'text-amber-300'
                            }`}
                          >
                            Risiko {Math.round(pLateVal * 100)}%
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
                        <input
                          ref={isSavingThis ? noteInputRef : undefined}
                          type="text"
                          value={noteDraft}
                          onChange={(e) => setNoteDraft(e.target.value)}
                          maxLength={240}
                          placeholder="Catatan kecil (opsional) — misal: Meeting kelompok di kampus, bawa jas hujan"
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
                            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-emerald-500 hover:bg-emerald-400 text-[#0e1013] text-xs font-semibold transition-colors cursor-pointer"
                          >
                            <Check className="w-3.5 h-3.5" />
                            <span>Simpan Nota</span>
                          </button>
                        </div>
                      </div>
                    </form>
                  </div>
                </div>

                {/* Progressive Disclosure Expanded Details (GPU grid-template-rows) */}
                <div className="disclosure-grid" data-open={isExpanded ? 'true' : 'false'}>
                  <div className="disclosure-inner">
                    <div className="px-4 pb-4 sm:px-5 sm:pb-5 pt-1">
                      <div className="rounded-lg bg-[#0e1013] border border-white/[0.08] overflow-hidden divide-y divide-white/[0.08]">
                        {/* 3 Detailed Metrics with Clean Proportional Bars */}
                        <div className="grid grid-cols-1 sm:grid-cols-3 divide-y sm:divide-y-0 sm:divide-x divide-white/[0.08]">
                          <div className="p-3.5 space-y-2">
                            <div className="flex items-center justify-between text-xs">
                              <span className="text-zinc-400">Risiko Terlambat</span>
                              <span className="font-medium text-zinc-100 tabular-nums">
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
                              <span className="text-zinc-400">Emisi Karbon (CO₂)</span>
                              <span className="font-medium text-zinc-100 tabular-nums">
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
                              <span className="font-medium text-zinc-100 tabular-nums">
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

                        {/* Contextual Explanation & Score */}
                        <div className="px-3.5 py-2.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs text-zinc-400">
                          <p className="leading-relaxed">
                            {opt.detail || opt.aqi_risk || 'Estimasi dihitung berdasarkan kondisi rute dan cuaca terkini.'}
                          </p>
                          <div className="flex items-center gap-3 shrink-0">
                            <span className="text-[11px] text-zinc-500 tabular-nums whitespace-nowrap">
                              Indeks penalti: <strong className="text-zinc-200">{penalty}</strong>
                            </span>
                            {!showPrimarySaveBtn && onSaveNote && (
                              <button
                                type="button"
                                onClick={() => handleToggleSaveForm(opt.key)}
                                className="inline-flex items-center gap-1 px-2 py-1 rounded-md border border-white/10 bg-white/[0.03] hover:bg-white/[0.07] text-[11px] text-zinc-300 hover:text-zinc-100 transition-colors cursor-pointer whitespace-nowrap"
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
