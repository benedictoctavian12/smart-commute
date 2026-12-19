import { AlertCircle } from 'lucide-react'
import SectionHeader from '../layout/SectionHeader'
import CommuteMap from './CommuteMap'
import MlModelsSidePanel from './MlModelsSidePanel'

export default function Simulator(props) {
  const {
    errorMsg,
    handleAnalyze,
    onNavigateEvaluasi,
  } = props

  return (
    <div className="w-full max-w-6xl mx-auto px-4 sm:px-6 space-y-5 sm:space-y-6">
      <SectionHeader
        chapter="02"
        kicker="Simulasi"
        title="Simulasi Rute"
        subtitle="Isi lokasi, atur jam berangkat, pantau 3 model & rute langsung di peta."
        tone="emerald"
        compact
      />

      {errorMsg && (
        <div
          role="alert"
          className="flex items-center gap-2.5 px-4 py-3 rounded-xl bg-amber-500/10 border border-amber-500/30 text-amber-200 text-xs"
        >
          <AlertCircle className="w-4 h-4 text-amber-400 shrink-0" />
          <span>{errorMsg}</span>
        </div>
      )}

      {/* Cockpit UTUH — Peta tidak dibungkus opacity-0 reset */}
      <CommuteMap
        {...props}
        onAnalyze={handleAnalyze}
        onSelectRoute={props.setSelectedRouteId}
        sidePanel={<MlModelsSidePanel onNavigateEvaluasi={onNavigateEvaluasi} />}
      />
    </div>
  )
}
