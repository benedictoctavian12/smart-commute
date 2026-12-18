import LocationInputs from './controlpanel/LocationInputs'
import ScheduleControls from './controlpanel/ScheduleControls'
import ModeControls from './controlpanel/ModeControls'

export default function ControlPanel(props) {
  return (
    <div className="relative overflow-hidden bg-slate-900/95 border border-slate-800/90 rounded-2xl shadow-2xl">
      <div
        aria-hidden="true"
        className="h-[2px] w-full bg-gradient-to-r from-sky-500/70 via-emerald-400/70 to-indigo-500/70"
      />
      <div className="p-4 space-y-4">
        {/* Header Panel */}
        <div className="flex items-center justify-between pb-2.5 border-b border-slate-800/80">
          <div className="flex items-center gap-2">
            <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
            <h2 className="text-xs font-mono font-bold uppercase tracking-wider text-slate-200">
              Parameter Perjalanan
            </h2>
          </div>
          <span className="text-[10px] text-sky-300 bg-sky-500/10 border border-sky-500/25 px-2 py-0.5 rounded-full font-mono">
            DSS v2.0
          </span>
        </div>

        {/* 1. Kontrol Input Titik Lokasi */}
        <LocationInputs {...props} />

        {/* 2. Kontrol Waktu & Kalender */}
        <ScheduleControls {...props} />

        {/* 3. Kontrol Moda & Tombol Analisis */}
        <ModeControls {...props} />
      </div>
    </div>
  )
}
