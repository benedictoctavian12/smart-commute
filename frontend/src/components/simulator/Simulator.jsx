import { AlertCircle } from 'lucide-react'
import CommuteMap from './CommuteMap'
import MlModelsSidePanel from './MlModelsSidePanel'

export default function Simulator(props) {
  const {
    errorMsg,
    handleAnalyze,
    onNavigateEvaluasi,
  } = props

  return (
    <div className="w-full max-w-6xl mx-auto px-4 sm:px-6 space-y-4 sm:space-y-5">
      {/* Compact Header agar ControlPanel + Peta + Panel 3 Model muat utuh dalam 1 layar */}
      <header className="flex flex-col sm:flex-row sm:items-end justify-between gap-1.5">
        <div className="space-y-1">
          <p className="font-mono text-[11px] font-medium uppercase tracking-[0.18em] text-emerald-400">
            02 &bull; Simulasi
          </p>
          <h2 className="text-xl sm:text-2xl font-bold text-zinc-50 tracking-tight">
            Atur Rute &amp; Pantau Peta
          </h2>
        </div>
        <p className="text-xs text-zinc-400">
          Isi lokasi, pilih jam berangkat, lalu jalankan analisis.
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

      {/* Cockpit UTUH tanpa ScrollReveal opacity-0 agar peta selalu stabil & tajam */}
      <CommuteMap
        {...props}
        onAnalyze={handleAnalyze}
        onSelectRoute={props.setSelectedRouteId}
        sidePanel={<MlModelsSidePanel onNavigateEvaluasi={onNavigateEvaluasi} />}
      />
    </div>
  )
}
