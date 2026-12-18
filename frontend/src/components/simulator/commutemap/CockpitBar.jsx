import {
  ArrowUpDown,
  Calendar,
  Clock,
  Compass,
  Gauge,
  MapPin,
  Search,
  Sparkles,
} from 'lucide-react'

export default function CockpitBar({
  originText,
  setOriginText,
  destText,
  setDestText,
  pickingTarget,
  setPickingTarget,
  resolvingPin,
  onSwapLocations,
  selectedMode,
  setSelectedMode,
  driverSkill,
  setDriverSkill,
  departureTime,
  setDepartureTime,
  dayType,
  setDayType,
  targetArrivalTime,
  setTargetArrivalTime,
  onSearchOrigin,
  onSearchDest,
  onAnalyze,
  loading,
}) {
  const togglePinMode = (target) => {
    if (!setPickingTarget) return
    setPickingTarget((prev) => (prev === target ? null : target))
  }

  return (
    <div className="relative overflow-hidden rounded-2xl bg-slate-900/95 border border-slate-800/90 shadow-2xl">
      {/* Top accent highlight line */}
      <div
        aria-hidden="true"
        className="h-[2px] w-full bg-gradient-to-r from-sky-500/70 via-emerald-400/70 to-indigo-500/70"
      />

      <div className="p-3.5 sm:p-4 space-y-3.5">
        {/* Header Strip */}
        <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-slate-800/80">
          <div className="flex items-center gap-2">
            <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
            <span className="text-[11px] font-mono font-bold uppercase tracking-wider text-slate-200">
              Corridor Planner &bull; Titik Asal &amp; Tujuan
            </span>
          </div>
          <span className="text-[10px] font-mono text-slate-400">
            Ketik alamat, klik Pin, atau geser marker A/B di peta
          </span>
        </div>

        {/* Modern Layered Plating Block: Asal -> Tujuan with Vertical Connector Rail & Integrated Swap */}
        <div className="relative rounded-2xl bg-slate-950/90 border border-slate-800/90 p-3 shadow-inner">
          <div className="flex items-stretch gap-3">
            {/* Vertical Connector Rail A -> B */}
            <div className="hidden sm:flex flex-col items-center py-2.5 shrink-0" aria-hidden="true">
              <span className="w-6 h-6 rounded-full bg-gradient-to-br from-sky-400 to-emerald-400 text-slate-950 font-black text-[11px] flex items-center justify-center shadow-md shadow-sky-500/30">
                A
              </span>
              <div className="w-[2px] flex-1 my-1.5 border-l-2 border-dashed border-slate-700/90" />
              <span className="w-6 h-6 rounded-full bg-gradient-to-br from-rose-400 to-orange-400 text-slate-950 font-black text-[11px] flex items-center justify-center shadow-md shadow-rose-500/30">
                B
              </span>
            </div>

            {/* Stacked Location Rows */}
            <div className="flex-1 min-w-0 space-y-2.5">
              {/* Row A: Asal */}
              <div
                className={`flex items-center gap-1.5 sm:gap-2 px-3 py-2 rounded-xl bg-slate-900/90 border transition-all ${
                  pickingTarget === 'origin'
                    ? 'border-sky-400 ring-1 ring-sky-400/40 bg-sky-950/30'
                    : 'border-slate-800 hover:border-slate-700 focus-within:border-sky-500/80'
                }`}
              >
                <span className="sm:hidden w-5 h-5 rounded-full bg-gradient-to-br from-sky-400 to-emerald-400 text-slate-950 font-black text-[10px] flex items-center justify-center shrink-0">
                  A
                </span>
                <div className="flex-1 min-w-0">
                  <span className="block text-[9px] font-mono uppercase tracking-wider text-sky-400/90 font-bold leading-none mb-0.5">
                    Titik Asal {resolvingPin === 'origin' ? '• Mencari alamat...' : ''}
                  </span>
                  <input
                    type="text"
                    value={originText ?? ''}
                    onChange={(e) => setOriginText(e.target.value)}
                    onKeyDown={(e) => e.key === 'Enter' && onSearchOrigin && onSearchOrigin()}
                    placeholder="Ketik alamat atau klik Pin Asal..."
                    className="w-full min-w-0 bg-transparent text-xs sm:text-[13px] text-white placeholder-slate-500 focus:outline-none"
                  />
                </div>
                <button
                  type="button"
                  onClick={() => togglePinMode('origin')}
                  title="Pilih Titik Asal di Peta"
                  className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-[11px] font-semibold border transition cursor-pointer shrink-0 ${
                    pickingTarget === 'origin'
                      ? 'bg-sky-400 text-slate-950 border-sky-300 shadow-md shadow-sky-500/30'
                      : 'bg-sky-500/10 text-sky-300 border-sky-500/30 hover:bg-sky-500/20'
                  }`}
                >
                  <MapPin className="w-3.5 h-3.5" />
                  <span className="hidden md:inline">Pin Asal</span>
                </button>
                <button
                  type="button"
                  onClick={onSearchOrigin}
                  title="Cari Alamat Asal"
                  className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 text-[11px] font-semibold border border-slate-700/80 transition cursor-pointer shrink-0"
                >
                  <Search className="w-3 h-3" />
                  <span className="hidden sm:inline">Cari</span>
                </button>
              </div>

              {/* Row B: Tujuan */}
              <div
                className={`flex items-center gap-1.5 sm:gap-2 px-3 py-2 rounded-xl bg-slate-900/90 border transition-all ${
                  pickingTarget === 'destination'
                    ? 'border-rose-400 ring-1 ring-rose-400/40 bg-rose-950/30'
                    : 'border-slate-800 hover:border-slate-700 focus-within:border-rose-500/80'
                }`}
              >
                <span className="sm:hidden w-5 h-5 rounded-full bg-gradient-to-br from-rose-400 to-orange-400 text-slate-950 font-black text-[10px] flex items-center justify-center shrink-0">
                  B
                </span>
                <div className="flex-1 min-w-0">
                  <span className="block text-[9px] font-mono uppercase tracking-wider text-rose-400/90 font-bold leading-none mb-0.5">
                    Titik Tujuan {resolvingPin === 'destination' ? '• Mencari alamat...' : ''}
                  </span>
                  <input
                    type="text"
                    value={destText ?? ''}
                    onChange={(e) => setDestText(e.target.value)}
                    onKeyDown={(e) => e.key === 'Enter' && onSearchDest && onSearchDest()}
                    placeholder="Ketik alamat atau klik Pin Tujuan..."
                    className="w-full min-w-0 bg-transparent text-xs sm:text-[13px] text-white placeholder-slate-500 focus:outline-none"
                  />
                </div>
                <button
                  type="button"
                  onClick={() => togglePinMode('destination')}
                  title="Pilih Titik Tujuan di Peta"
                  className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-[11px] font-semibold border transition cursor-pointer shrink-0 ${
                    pickingTarget === 'destination'
                      ? 'bg-rose-500 text-white border-rose-300 shadow-md shadow-rose-500/30'
                      : 'bg-rose-500/10 text-rose-300 border-rose-500/30 hover:bg-rose-500/20'
                  }`}
                >
                  <MapPin className="w-3.5 h-3.5" />
                  <span className="hidden md:inline">Pin Tujuan</span>
                </button>
                <button
                  type="button"
                  onClick={onSearchDest}
                  title="Cari Alamat Tujuan"
                  className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 text-[11px] font-semibold border border-slate-700/80 transition cursor-pointer shrink-0"
                >
                  <Search className="w-3 h-3" />
                  <span className="hidden sm:inline">Cari</span>
                </button>
              </div>
            </div>

            {/* Integrated Swap Rail Button */}
            <div className="flex items-center shrink-0">
              <button
                type="button"
                onClick={onSwapLocations}
                title="Tukar Titik Asal & Tujuan"
                className="h-full min-h-[44px] px-2.5 sm:px-3 rounded-xl bg-slate-900 hover:bg-slate-800 border border-slate-700/80 hover:border-sky-400/50 text-slate-300 hover:text-sky-300 transition-all duration-200 hover:-translate-y-0.5 active:scale-95 flex flex-col items-center justify-center gap-1 cursor-pointer"
              >
                <ArrowUpDown className="w-4 h-4 text-sky-400" />
                <span className="text-[10px] font-mono font-bold">Tukar</span>
              </button>
            </div>
          </div>
        </div>

        {/* Sleek Parameter Controls & Analyze Button */}
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2.5 items-end">
          <div className="space-y-1">
            <label className="text-[10px] font-mono uppercase tracking-wider text-slate-400 flex items-center gap-1">
              <Compass className="w-3 h-3 text-sky-400" /> Moda
            </label>
            <select
              value={selectedMode}
              onChange={(e) => setSelectedMode(e.target.value)}
              className="w-full bg-slate-950/95 border border-slate-800 hover:border-slate-700 rounded-xl px-2.5 py-2 text-xs text-white focus:outline-none focus:border-sky-500 transition cursor-pointer"
            >
              <option value="motorcycle">🏍️ Motor</option>
              <option value="car">🚗 Mobil</option>
              <option value="krl">🚆 KRL / Transit</option>
            </select>
          </div>

          <div className="space-y-1">
            <label className="text-[10px] font-mono uppercase tracking-wider text-slate-400 flex items-center gap-1">
              <Gauge className="w-3 h-3 text-amber-400" /> Gaya Nyetir
            </label>
            <select
              value={driverSkill}
              onChange={(e) => setDriverSkill(e.target.value)}
              className="w-full bg-slate-950/95 border border-slate-800 hover:border-slate-700 rounded-xl px-2.5 py-2 text-xs text-white focus:outline-none focus:border-sky-500 transition cursor-pointer"
            >
              <option value="pro">⚡ Sat-set / Pro</option>
              <option value="normal">🚙 Normal</option>
              <option value="beginner">🔰 Pemula</option>
            </select>
          </div>

          <div className="space-y-1">
            <label className="text-[10px] font-mono uppercase tracking-wider text-slate-400 flex items-center gap-1">
              <Clock className="w-3 h-3 text-emerald-400" /> Berangkat
            </label>
            <input
              type="time"
              value={departureTime ?? '07:30'}
              onChange={(e) => setDepartureTime(e.target.value)}
              className="w-full bg-slate-950/95 border border-slate-800 hover:border-slate-700 rounded-xl px-2.5 py-1.5 text-xs text-white focus:outline-none focus:border-sky-500 transition"
            />
          </div>

          <div className="space-y-1">
            <label className="text-[10px] font-mono uppercase tracking-wider text-slate-400 flex items-center gap-1">
              <Clock className="w-3 h-3 text-rose-400" /> Target Tiba
            </label>
            <input
              type="time"
              value={targetArrivalTime ?? '09:00'}
              onChange={(e) => setTargetArrivalTime(e.target.value)}
              className="w-full bg-slate-950/95 border border-slate-800 hover:border-slate-700 rounded-xl px-2.5 py-1.5 text-xs text-white focus:outline-none focus:border-sky-500 transition"
            />
          </div>

          <div className="space-y-1">
            <label className="text-[10px] font-mono uppercase tracking-wider text-slate-400 flex items-center gap-1">
              <Calendar className="w-3 h-3 text-indigo-400" /> Tipe Hari
            </label>
            <select
              value={dayType}
              onChange={(e) => setDayType(e.target.value)}
              className="w-full bg-slate-950/95 border border-slate-800 hover:border-slate-700 rounded-xl px-2.5 py-2 text-xs text-white focus:outline-none focus:border-sky-500 transition cursor-pointer"
            >
              <option value="weekday">Hari Kerja</option>
              <option value="weekend">Akhir Pekan</option>
              <option value="holiday">Hari Libur</option>
            </select>
          </div>

          <div className="col-span-2 sm:col-span-1">
            <button
              type="button"
              onClick={onAnalyze}
              disabled={loading}
              className="w-full py-2 px-3 bg-gradient-to-r from-sky-400 to-emerald-400 hover:brightness-110 text-slate-950 font-extrabold text-xs rounded-xl shadow-lg shadow-sky-500/20 transition-all duration-200 hover:-translate-y-0.5 active:scale-[0.98] disabled:opacity-50 flex items-center justify-center gap-1.5 cursor-pointer"
            >
              <Sparkles className="w-3.5 h-3.5" />
              <span>{loading ? 'Menghitung...' : 'Analisis DSS'}</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}
