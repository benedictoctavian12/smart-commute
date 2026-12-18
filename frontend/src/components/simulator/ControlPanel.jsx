import { useState } from 'react'
import {
  ArrowRight,
  Bike,
  Car,
  ChevronDown,
  CloudSun,
  SlidersHorizontal,
  TrainFront,
} from 'lucide-react'
import LocationInputs from './controlpanel/LocationInputs'

const JAKARTA_PRESETS = [
  {
    id: 'citra-binus',
    label: 'Citra 2 → BINUS',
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

const MODE_OPTIONS = [
  { value: 'motorcycle', label: 'Motor', Icon: Bike },
  { value: 'car', label: 'Mobil', Icon: Car },
  { value: 'krl', label: 'KRL', Icon: TrainFront },
]

const DAY_LABELS = {
  weekday: 'Hari Kerja',
  weekend: 'Akhir Pekan',
  holiday: 'Libur',
}

const SKILL_LABELS = {
  pro: 'Cepat',
  normal: 'Normal',
  beginner: 'Santai',
}

export default function ControlPanel(props) {
  const {
    originText,
    destText,
    departureTime,
    setDepartureTime,
    targetArrivalTime,
    setTargetArrivalTime,
    dayType,
    setDayType,
    selectedMode,
    setSelectedMode,
    driverSkill,
    setDriverSkill,
    summary,
    onApplyPreset,
    handleApplyPreset,
    onAnalyze,
    handleAnalyze,
    loading,
  } = props

  const [showAdvanced, setShowAdvanced] = useState(false)
  const applyPreset = onApplyPreset || handleApplyPreset
  const runAnalyze = onAnalyze || handleAnalyze

  const activeModeIdx = Math.max(
    0,
    MODE_OPTIONS.findIndex((m) => m.value === selectedMode)
  )

  const liveWeather = summary?.weather_live || null
  const weatherRainMm =
    liveWeather?.rain_mm != null
      ? Number(liveWeather.rain_mm)
      : liveWeather?.precipitation != null
        ? Number(liveWeather.precipitation)
        : 0

  return (
    <div className="rounded-xl bg-[#13161b] border border-white/10 overflow-hidden divide-y divide-white/10">
      {/* 1. Lokasi Asal & Tujuan (Core) */}
      <LocationInputs
        {...props}
        onSwapLocations={props.onSwapLocations || props.handleSwapLocations}
        onSearchOrigin={props.onSearchOrigin || props.handleSearchOrigin}
        onSearchDest={props.onSearchDest || props.handleSearchDest}
      />

      {/* 2. Bar Kontrol Inti: Jam Berangkat + Moda + Toggle Opsi + Analisis */}
      <div className="px-3.5 py-2.5 sm:px-4 flex flex-col lg:flex-row lg:items-center justify-between gap-2.5 bg-[#101318]">
        <div className="flex flex-wrap sm:flex-nowrap items-center gap-2.5 flex-1 min-w-0">
          {/* Jam Berangkat */}
          <div className="flex items-center gap-2 px-2.5 py-1.5 rounded-lg bg-[#0e1013] border border-white/10 shrink-0">
            <label
              htmlFor="departure-time-input"
              className="text-[10px] font-medium uppercase tracking-wider text-zinc-400"
            >
              Jam
            </label>
            <input
              id="departure-time-input"
              type="time"
              value={departureTime ?? '07:30'}
              onChange={(e) => setDepartureTime(e.target.value)}
              className="bg-transparent font-mono text-xs sm:text-[13px] font-semibold text-zinc-100 tabular-nums focus:outline-none cursor-pointer"
            />
          </div>

          {/* Moda Segmented Control */}
          <div
            role="radiogroup"
            aria-label="Pilih Moda Kendaraan"
            className="relative grid grid-cols-3 p-0.5 rounded-lg bg-[#0e1013] border border-white/10 flex-1 min-w-[190px] max-w-[280px]"
          >
            <div
              aria-hidden="true"
              className="tab-indicator-ease pointer-events-none absolute top-0.5 bottom-0.5 left-0.5 w-[calc((100%-4px)/3)] rounded-md bg-emerald-500/15 border border-emerald-500/35"
              style={{ transform: `translate3d(${activeModeIdx * 100}%, 0, 0)` }}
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
                  className={`relative z-10 inline-flex items-center justify-center gap-1 py-1.5 text-xs font-medium rounded-md transition-colors cursor-pointer ${
                    isSelected ? 'text-emerald-300' : 'text-zinc-400 hover:text-zinc-200'
                  }`}
                >
                  <IconComp className="w-3.5 h-3.5 shrink-0" />
                  <span>{item.label}</span>
                </button>
              )
            })}
          </div>

          {/* Progressive Disclosure Toggle: Opsi Lanjutan & Preset */}
          <button
            type="button"
            onClick={() => setShowAdvanced((prev) => !prev)}
            aria-expanded={showAdvanced}
            className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border text-xs font-medium transition-colors cursor-pointer shrink-0 ${
              showAdvanced
                ? 'bg-emerald-500/12 border-emerald-500/35 text-emerald-300'
                : 'bg-[#0e1013] hover:bg-white/[0.04] border-white/10 text-zinc-300'
            }`}
          >
            <SlidersHorizontal className="w-3.5 h-3.5 shrink-0" />
            <span>Opsi</span>
            <span className="hidden xl:inline font-mono text-[10.5px] text-zinc-400">
              • {targetArrivalTime || '09:00'} • {DAY_LABELS[dayType] || 'Hari Kerja'}
            </span>
            <ChevronDown
              className={`w-3.5 h-3.5 transition-transform duration-200 ${
                showAdvanced ? 'rotate-180 text-emerald-400' : 'text-zinc-500'
              }`}
            />
          </button>
        </div>

        {/* Right: Dynamic Hourly Weather Chip (if available) + Primary CTA */}
        <div className="flex items-center justify-between lg:justify-end gap-2.5 shrink-0">
          {liveWeather && (
            <div
              className={`hidden sm:inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border font-mono text-[11px] tabular-nums ${
                liveWeather.is_fallback
                  ? 'bg-amber-500/10 border-amber-500/25 text-amber-200'
                  : liveWeather.is_raining
                    ? 'bg-amber-500/10 border-amber-500/25 text-amber-200'
                    : 'bg-white/[0.03] border-white/10 text-zinc-300'
              }`}
              title={`Prakiraan cuaca jam ${liveWeather.forecast_hour || departureTime}`}
            >
              <CloudSun className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
              <span className="truncate max-w-[155px]">{liveWeather.condition}</span>
              {Number.isFinite(Number(liveWeather.temp)) && (
                <span className="text-zinc-400">{Math.round(Number(liveWeather.temp))}°C</span>
              )}
              {weatherRainMm > 0 && (
                <span className="text-amber-300">{weatherRainMm.toFixed(1)}mm</span>
              )}
            </div>
          )}

          <button
            type="button"
            onClick={runAnalyze}
            disabled={loading}
            className="w-full sm:w-auto px-4 py-2 rounded-lg bg-emerald-500 hover:bg-emerald-400 disabled:bg-emerald-500/40 text-[#0e1013] font-semibold text-xs sm:text-sm transition-colors disabled:cursor-not-allowed flex items-center justify-center gap-2 cursor-pointer whitespace-nowrap"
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
      </div>

      {/* 3. Sub-Menu Lanjutan (Collapsible Progressive Disclosure) */}
      <div className="disclosure-grid" data-open={showAdvanced ? 'true' : 'false'}>
        <div className="disclosure-inner">
          <div className="px-3.5 py-3 sm:px-4 bg-[#0e1013]/90 space-y-3">
            {/* Pengaturan Jadwal & Gaya Berkendara */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
              <div className="px-3 py-2 rounded-lg bg-[#13161b] border border-white/10 flex items-center justify-between gap-2">
                <label
                  htmlFor="arrival-time-input"
                  className="text-[10.5px] font-medium uppercase tracking-wider text-zinc-400"
                >
                  Target Tiba
                </label>
                <input
                  id="arrival-time-input"
                  type="time"
                  value={targetArrivalTime ?? '09:00'}
                  onChange={(e) => setTargetArrivalTime(e.target.value)}
                  className="bg-transparent font-mono text-xs font-semibold text-zinc-100 tabular-nums focus:outline-none cursor-pointer"
                />
              </div>

              <div className="px-3 py-2 rounded-lg bg-[#13161b] border border-white/10 flex items-center justify-between gap-2">
                <label
                  htmlFor="day-type-select"
                  className="text-[10.5px] font-medium uppercase tracking-wider text-zinc-400"
                >
                  Hari
                </label>
                <select
                  id="day-type-select"
                  value={dayType}
                  onChange={(e) => setDayType(e.target.value)}
                  className="bg-transparent text-xs font-medium text-zinc-100 focus:outline-none cursor-pointer [&>option]:bg-[#13161b] [&>option]:text-zinc-100"
                >
                  <option value="weekday">Hari Kerja</option>
                  <option value="weekend">Akhir Pekan</option>
                  <option value="holiday">Hari Libur</option>
                </select>
              </div>

              <div className="px-3 py-2 rounded-lg bg-[#13161b] border border-white/10 flex items-center justify-between gap-2">
                <label
                  htmlFor="driver-skill-select"
                  className="text-[10.5px] font-medium uppercase tracking-wider text-zinc-400"
                >
                  Gaya ({SKILL_LABELS[driverSkill] || 'Normal'})
                </label>
                <select
                  id="driver-skill-select"
                  value={driverSkill}
                  onChange={(e) => setDriverSkill(e.target.value)}
                  className="bg-transparent text-xs font-medium text-zinc-100 focus:outline-none cursor-pointer [&>option]:bg-[#13161b] [&>option]:text-zinc-100"
                >
                  <option value="pro">Cepat</option>
                  <option value="normal">Normal</option>
                  <option value="beginner">Santai</option>
                </select>
              </div>
            </div>

            {/* Preset Rute Cepat Jakarta */}
            <div className="flex flex-wrap items-center justify-between gap-2 pt-1 border-t border-white/[0.07]">
              <div className="flex flex-wrap items-center gap-1.5">
                <span className="text-[10.5px] uppercase tracking-wider text-zinc-500 mr-1">
                  Preset:
                </span>
                {JAKARTA_PRESETS.map((preset) => {
                  const isActive =
                    originText === preset.originText && destText === preset.destText
                  return (
                    <button
                      key={preset.id}
                      type="button"
                      onClick={() => applyPreset && applyPreset(preset)}
                      className={`px-2.5 py-1 rounded-md text-[11px] font-medium border transition-colors cursor-pointer ${
                        isActive
                          ? 'bg-emerald-500/15 text-emerald-300 border-emerald-500/35'
                          : 'bg-[#13161b] text-zinc-300 border-white/10 hover:bg-white/[0.06] hover:text-zinc-100'
                      }`}
                    >
                      {preset.label}
                    </button>
                  )
                })}
              </div>

              <span className="font-mono text-[10.5px] text-zinc-500">
                Cuaca mengikuti jam {departureTime || '07:30'} WIB
              </span>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
