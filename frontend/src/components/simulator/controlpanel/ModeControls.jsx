import { ArrowRight, Bike, Car, TrainFront } from 'lucide-react'

const MODE_OPTIONS = [
  { value: 'motorcycle', label: 'Motor', Icon: Bike },
  { value: 'car', label: 'Mobil', Icon: Car },
  { value: 'krl', label: 'KRL', Icon: TrainFront },
]

export default function ModeControls({
  selectedMode,
  setSelectedMode,
  driverSkill,
  setDriverSkill,
  onAnalyze,
  loading,
}) {
  const activeIdx = Math.max(
    0,
    MODE_OPTIONS.findIndex((m) => m.value === selectedMode)
  )

  return (
    <div className="px-4 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3 h-full">
      {/* Mode Segmented Control with Sliding Active Pill */}
      <div className="flex flex-wrap sm:flex-nowrap items-center gap-3 flex-1 min-w-0">
        <div className="flex-1 min-w-[200px]">
          <span className="block text-[10px] font-medium uppercase tracking-wider text-zinc-400 mb-1.5">
            Moda Pilihan
          </span>
          <div
            role="radiogroup"
            aria-label="Pilih Moda Kendaraan"
            className="relative grid grid-cols-3 p-0.5 rounded-lg bg-[#0e1013] border border-white/10"
          >
            {/* GPU Sliding Pill */}
            <div
              aria-hidden="true"
              className="tab-indicator-ease pointer-events-none absolute top-0.5 bottom-0.5 left-0.5 w-[calc((100%-4px)/3)] rounded-md bg-emerald-500/15 border border-emerald-500/35"
              style={{ transform: `translate3d(${activeIdx * 100}%, 0, 0)` }}
            />
            {MODE_OPTIONS.map((item) => {
              const IconComp = item.Icon
              const isSelected = selectedMode === item.value
              return (
                <button
                  key={item.value}
                  type="button"
                  role="radio"
                  aria-checked={isSelected}
                  onClick={() => setSelectedMode(item.value)}
                  className={`relative z-10 inline-flex items-center justify-center gap-1.5 py-1.5 text-xs font-medium rounded-md transition-all duration-200 cursor-pointer ${
                    isSelected ? 'text-emerald-300 scale-[1.02]' : 'text-zinc-400 hover:text-zinc-200'
                  }`}
                >
                  <IconComp
                    className={`w-3.5 h-3.5 transition-transform duration-200 ${
                      isSelected ? 'scale-105' : ''
                    }`}
                  />
                  <span>{item.label}</span>
                </button>
              )
            })}
          </div>
        </div>

        {/* Driving Style Select */}
        <div className="w-full sm:w-28 shrink-0">
          <label
            htmlFor="driver-skill-select"
            className="block text-[10px] font-medium uppercase tracking-wider text-zinc-400 mb-1.5"
          >
            Gaya Jalan
          </label>
          <select
            id="driver-skill-select"
            value={driverSkill}
            onChange={(e) => setDriverSkill(e.target.value)}
            className="w-full py-1.5 px-2.5 rounded-lg bg-[#0e1013] border border-white/10 text-xs font-medium text-zinc-100 focus:outline-none focus:border-emerald-500/50 cursor-pointer [&>option]:bg-[#13161b] [&>option]:text-zinc-100"
          >
            <option value="pro">Cepat</option>
            <option value="normal">Normal</option>
            <option value="beginner">Santai</option>
          </select>
        </div>
      </div>

      {/* Primary Action Button */}
      <button
        type="button"
        onClick={onAnalyze}
        disabled={loading}
        className="sm:self-end shrink-0 px-4 py-2 rounded-lg bg-emerald-500 hover:bg-emerald-400 disabled:bg-emerald-500/40 text-[#0e1013] font-semibold text-xs sm:text-sm transition-colors disabled:cursor-not-allowed flex items-center justify-center gap-2 cursor-pointer"
      >
        {loading ? (
          <>
            <span className="w-3.5 h-3.5 border-2 border-[#0e1013]/30 border-t-[#0e1013] rounded-full animate-spin" />
            <span>Menghitung...</span>
          </>
        ) : (
          <>
            <span>Analisis Rute</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </>
        )}
      </button>
    </div>
  )
}
