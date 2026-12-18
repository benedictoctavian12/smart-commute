import { AlertCircle } from 'lucide-react'
import CommuteMap from './CommuteMap'
import TelemetryBanner from './TelemetryBanner'
import ResultsGrid from './ResultsGrid'

export default function Simulator(props) {
  const {
    summary,
    results,
    errorMsg,
    handleAnalyze,
    routesPreview,
    selectedRouteId,
    originText,
    destText,
    originCoords,
    destCoords,
    departureTime,
    targetArrivalTime,
    dayType,
    driverSkill,
    selectedMode,
    loading,
    onSaveNote,
    onOpenNotes,
  } = props

  return (
    <div className="w-full max-w-6xl mx-auto px-4 sm:px-6 space-y-6">
      <header className="space-y-1.5">
        <p className="text-xs font-medium uppercase tracking-[0.16em] text-emerald-400">
          Simulasi Perjalanan
        </p>
        <h2 className="text-2xl sm:text-3xl font-semibold text-zinc-50 tracking-tight">
          Rencanakan rute &amp; bandingkan moda
        </h2>
        <p className="text-sm text-zinc-400 max-w-2xl">
          Tentukan lokasi asal dan tujuan, pilih jadwal berangkat, lalu jalankan analisis untuk melihat rekomendasi terbaik.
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
      />

      <TelemetryBanner
        summary={summary}
        routesPreview={routesPreview}
        selectedRouteId={selectedRouteId}
        departureTime={departureTime}
        dayType={dayType}
      />
      <ResultsGrid
        results={results}
        summary={summary}
        selectedMode={selectedMode}
        routesPreview={routesPreview}
        selectedRouteId={selectedRouteId}
        originText={originText}
        destText={destText}
        originCoords={originCoords}
        destCoords={destCoords}
        departureTime={departureTime}
        targetArrivalTime={targetArrivalTime}
        dayType={dayType}
        driverSkill={driverSkill}
        onAnalyze={handleAnalyze}
        onSaveNote={onSaveNote}
        onOpenNotes={onOpenNotes}
        loading={loading}
      />
    </div>
  )
}
