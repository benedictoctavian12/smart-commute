import LocationInputs from './controlpanel/LocationInputs'
import ScheduleControls from './controlpanel/ScheduleControls'
import ModeControls from './controlpanel/ModeControls'

const JAKARTA_PRESETS = [
  {
    id: 'citra-binus',
    label: 'Citra 2 → BINUS Anggrek',
    originText: 'Citra 2 Extension, Jakarta Barat',
    originCoords: [-6.1301, 106.6930],
    destText: 'BINUS Anggrek',
    destCoords: [-6.2018, 106.7822],
  },
  {
    id: 'bekasi-sudirman',
    label: 'Bekasi → Sudirman',
    originText: 'Stasiun Bekasi, Jawa Barat',
    originCoords: [-6.2361, 107.0005],
    destText: 'Dukuh Atas Sudirman, Jakarta Pusat',
    destCoords: [-6.2008, 106.8228],
  },
  {
    id: 'depok-scbd',
    label: 'Depok → SCBD',
    originText: 'Stasiun Depok Baru, Jawa Barat',
    originCoords: [-6.3913, 106.8217],
    destText: 'SCBD Sudirman, Jakarta Selatan',
    destCoords: [-6.2248, 106.8097],
  },
]

export default function ControlPanel(props) {
  const {
    originText,
    destText,
    onApplyPreset,
    handleApplyPreset,
  } = props

  const applyPreset = onApplyPreset || handleApplyPreset

  return (
    <div className="rounded-xl bg-[#13161b] border border-white/10 overflow-hidden divide-y divide-white/10">
      {/* 1. Preset Rute Cepat Jakarta */}
      <div className="px-4 py-2.5 flex flex-wrap items-center justify-between gap-2 bg-[#101318]">
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-[11px] font-medium text-zinc-400">
            Coba rute contoh:
          </span>
          <div className="flex flex-wrap items-center gap-1.5">
            {JAKARTA_PRESETS.map((preset) => {
              const isActive =
                originText === preset.originText && destText === preset.destText
              return (
                <button
                  key={preset.id}
                  type="button"
                  onClick={() => applyPreset && applyPreset(preset)}
                  className={`focus-lift px-2.5 py-1 rounded-md text-[11px] font-medium border transition-colors cursor-pointer ${
                    isActive
                      ? 'bg-emerald-500/15 text-emerald-300 border-emerald-500/35'
                      : 'bg-white/[0.03] text-zinc-300 border-white/10 hover:bg-white/[0.07] hover:text-zinc-100'
                  }`}
                >
                  {preset.label}
                </button>
              )
            })}
          </div>
        </div>

        <span className="hidden md:inline text-[11px] text-zinc-500">
          Ketik alamat, klik Pin, atau geser marker di peta
        </span>
      </div>

      {/* 2. Lokasi Asal & Tujuan (Unified, tanpa kotak bertumpuk) */}
      <LocationInputs
        {...props}
        onSwapLocations={props.onSwapLocations || props.handleSwapLocations}
        onSearchOrigin={props.onSearchOrigin || props.handleSearchOrigin}
        onSearchDest={props.onSearchDest || props.handleSearchDest}
      />

      {/* 3. Jadwal & Moda dalam 1 baris terstruktur */}
      <div className="grid grid-cols-1 lg:grid-cols-12 divide-y lg:divide-y-0 lg:divide-x divide-white/10">
        <div className="lg:col-span-5">
          <ScheduleControls {...props} />
        </div>
        <div className="lg:col-span-7">
          <ModeControls
            {...props}
            onAnalyze={props.onAnalyze || props.handleAnalyze}
          />
        </div>
      </div>
    </div>
  )
}
