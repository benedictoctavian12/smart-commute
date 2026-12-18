import { useEffect, useRef } from 'react'
import { AlertCircle } from 'lucide-react'
import CommuteMap from './CommuteMap'
import MlModelsSidePanel from './MlModelsSidePanel'
import AnalysisRevealStage from './AnalysisRevealStage'
import TelemetryBanner from './TelemetryBanner'
import ResultsGrid from './ResultsGrid'
import { useLiteMode } from '../three/use3DPerformance'

function prefersReducedMotion() {
  return (
    typeof window !== 'undefined' &&
    Boolean(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches)
  )
}

export default function Simulator(props) {
  const {
    summary,
    results,
    errorMsg,
    handleAnalyze,
    selectedRouteId,
    originText,
    destText,
    originCoords,
    destCoords,
    departureTime,
    targetArrivalTime,
    dayType,
    driverSkill,
    revealPhase = 'idle',
    pendingScrollToken = 0,
    consumePendingScroll,
    onSaveNote,
    onOpenNotes,
  } = props

  const { liteMode } = useLiteMode()
  const revealStageRef = useRef(null)
  const resultsAnchorRef = useRef(null)

  // Pastikan radar expand terlihat di layar laptop pendek sebelum scroll ke hasil penuh
  useEffect(() => {
    if (revealPhase !== 'expanding') return undefined
    if (prefersReducedMotion() || liteMode) return undefined

    const rafId = window.requestAnimationFrame(() => {
      revealStageRef.current?.scrollIntoView({
        behavior: 'smooth',
        block: 'nearest',
      })
    })
    return () => window.cancelAnimationFrame(rafId)
  }, [revealPhase, liteMode])

  // Auto-scroll hanya dipicu saat analisis rute baru selesai dijalankan
  useEffect(() => {
    if (!pendingScrollToken) return undefined

    const reduced = prefersReducedMotion() || liteMode
    const rafId = window.requestAnimationFrame(() => {
      consumePendingScroll?.()
      resultsAnchorRef.current?.scrollIntoView({
        behavior: reduced ? 'auto' : 'smooth',
        block: 'start',
      })
    })
    return () => window.cancelAnimationFrame(rafId)
  }, [pendingScrollToken, liteMode, consumePendingScroll])

  const showRevealAnimation = revealPhase === 'loading' || revealPhase === 'expanding'
  const hasAnalysisResults = Boolean(summary) && Array.isArray(results) && results.length > 0

  return (
    <div className="w-full max-w-6xl mx-auto px-4 sm:px-6 space-y-4 sm:space-y-5">
      {/* Compact Header agar ControlPanel + Peta + Panel ML muat nyaman dalam 1 layar desktop */}
      <header className="flex flex-col sm:flex-row sm:items-end justify-between gap-2">
        <div className="space-y-0.5">
          <p className="text-[11px] font-medium uppercase tracking-[0.16em] text-emerald-400">
            Simulasi Perjalanan
          </p>
          <h2 className="text-xl sm:text-2xl font-semibold text-zinc-50 tracking-tight">
            Rencanakan rute &amp; bandingkan moda
          </h2>
        </div>
        <p className="text-xs text-zinc-400 max-w-md sm:text-right">
          Tentukan asal, tujuan, dan jadwal berangkat, lalu jalankan analisis untuk melihat rekomendasi 3 moda.
        </p>
      </header>

      {errorMsg && (
        <div
          role="alert"
          className="flex items-center gap-2.5 px-4 py-3 rounded-xl bg-amber-500/10 border border-amber-500/30 text-amber-200 text-xs"
        >
          <AlertCircle className="w-4 h-4 text-amber-400 shrink-0" />
          <span>{errorMsg}</span>
        </div>
      )}

      <CommuteMap
        {...props}
        onAnalyze={handleAnalyze}
        onSelectRoute={props.setSelectedRouteId}
        sidePanel={<MlModelsSidePanel />}
      />

      {/* Expanding Radar / Telemetry Ring saat analisis baru selesai (menggantikan preview statis) */}
      {showRevealAnimation && (
        <div ref={revealStageRef} className="scroll-mt-20">
          <AnalysisRevealStage phase={revealPhase} summary={summary} />
        </div>
      )}

      {/* Panel Hasil Analisis Lengkap */}
      {!showRevealAnimation && hasAnalysisResults && (
        <div
          ref={resultsAnchorRef}
          className={`space-y-5 scroll-mt-20 ${
            revealPhase === 'revealed' ? 'analysis-results-enter' : ''
          }`}
        >
          <TelemetryBanner summary={summary} />
          <ResultsGrid
            results={results}
            summary={summary}
            selectedRouteId={selectedRouteId}
            originText={originText}
            destText={destText}
            originCoords={originCoords}
            destCoords={destCoords}
            departureTime={departureTime}
            targetArrivalTime={targetArrivalTime}
            dayType={dayType}
            driverSkill={driverSkill}
            onSaveNote={onSaveNote}
            onOpenNotes={onOpenNotes}
          />
        </div>
      )}
    </div>
  )
}
