import { ArrowLeftRight, MapPin } from 'lucide-react'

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
    <div className="bg-slate-900/95 border border-slate-800 rounded-2xl p-3.5 shadow-xl space-y-3 backdrop-blur-xl">
      {/* Baris 1: Input Alamat Asal, Tombol Pin, Tukar, dan Tujuan */}
      <div className="grid grid-cols-1 md:grid-cols-12 gap-2.5 items-center">
        {/* Asal */}
        <div
          className={`md:col-span-5 flex items-center gap-1.5 bg-slate-950/85 border px-2.5 py-1.5 rounded-xl transition-colors ${
            pickingTarget === 'origin'
              ? 'border-sky-400 ring-1 ring-sky-400/40'
              : 'border-slate-800 focus-within:border-sky-500'
          }`}
        >
          <span className="w-5 h-5 rounded-full bg-gradient-to-br from-sky-400 to-emerald-400 text-slate-950 font-extrabold text-[10px] flex items-center justify-center shrink-0">
            A
          </span>
          <input
            type="text"
            value={originText}
            onChange={(e) => setOriginText(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && onSearchOrigin && onSearchOrigin()}
            placeholder={resolvingPin === 'origin' ? 'Mencari alamat...' : 'Cari atau pin lokasi asal...'}
            className="w-full min-w-0 bg-transparent text-xs text-white placeholder-slate-500 focus:outline-none"
          />
          {resolvingPin === 'origin' && (
            <span className="text-[10px] font-mono text-sky-400 animate-pulse shrink-0">...</span>
          )}
          <button
            type="button"
            onClick={() => togglePinMode('origin')}
            title="Pilih Titik Asal di Peta"
            className={`inline-flex items-center gap-1 px-2 py-1 rounded-lg text-[11px] font-semibold border transition cursor-pointer shrink-0 ${
              pickingTarget === 'origin'
                ? 'bg-sky-500 text-slate-950 border-sky-300 shadow-md shadow-sky-500/30'
                : 'bg-sky-500/10 text-sky-300 border-sky-500/30 hover:bg-sky-500/20'
            }`}
          >
            <MapPin className="w-3 h-3" />
            <span className="hidden sm:inline">Pin Asal</span>
          </button>
          <button
            type="button"
            onClick={onSearchOrigin}
            className="text-[11px] font-semibold text-slate-300 hover:text-white px-2 py-1 bg-slate-800 rounded-lg hover:bg-slate-700 transition cursor-pointer shrink-0"
          >
            Cari
          </button>
        </div>

        {/* Tombol Tukar Asal ↔ Tujuan */}
        <div className="flex md:col-span-2 justify-center">
          <button
            type="button"
            onClick={onSwapLocations}
            title="Tukar Titik Asal dan Tujuan"
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-950/90 hover:bg-slate-800 border border-slate-700/80 text-slate-300 hover:text-white text-[11px] font-semibold transition active:scale-95 cursor-pointer"
          >
            <ArrowLeftRight className="w-3.5 h-3.5 text-sky-400" />
            <span>Tukar</span>
          </button>
        </div>

        {/* Tujuan */}
        <div
          className={`md:col-span-5 flex items-center gap-1.5 bg-slate-950/85 border px-2.5 py-1.5 rounded-xl transition-colors ${
            pickingTarget === 'destination'
              ? 'border-rose-400 ring-1 ring-rose-400/40'
              : 'border-slate-800 focus-within:border-rose-500'
          }`}
        >
          <span className="w-5 h-5 rounded-full bg-gradient-to-br from-rose-400 to-orange-400 text-slate-950 font-extrabold text-[10px] flex items-center justify-center shrink-0">
            B
          </span>
          <input
            type="text"
            value={destText}
            onChange={(e) => setDestText(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && onSearchDest && onSearchDest()}
            placeholder={resolvingPin === 'destination' ? 'Mencari alamat...' : 'Cari atau pin lokasi tujuan...'}
            className="w-full min-w-0 bg-transparent text-xs text-white placeholder-slate-500 focus:outline-none"
          />
          {resolvingPin === 'destination' && (
            <span className="text-[10px] font-mono text-rose-400 animate-pulse shrink-0">...</span>
          )}
          <button
            type="button"
            onClick={() => togglePinMode('destination')}
            title="Pilih Titik Tujuan di Peta"
            className={`inline-flex items-center gap-1 px-2 py-1 rounded-lg text-[11px] font-semibold border transition cursor-pointer shrink-0 ${
              pickingTarget === 'destination'
                ? 'bg-rose-500 text-white border-rose-300 shadow-md shadow-rose-500/30'
                : 'bg-rose-500/10 text-rose-300 border-rose-500/30 hover:bg-rose-500/20'
            }`}
          >
            <MapPin className="w-3 h-3" />
            <span className="hidden sm:inline">Pin Tujuan</span>
          </button>
          <button
            type="button"
            onClick={onSearchDest}
            className="text-[11px] font-semibold text-slate-300 hover:text-white px-2 py-1 bg-slate-800 rounded-lg hover:bg-slate-700 transition cursor-pointer shrink-0"
          >
            Cari
          </button>
        </div>
      </div>

      {/* Baris 2: Parameter Filter & Tombol Eksekusi Analisis */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2 items-center pt-1 border-t border-slate-800/60">
        <div>
          <label className="text-[10px] text-slate-400 block mb-0.5 font-medium">Moda</label>
          <select
            value={selectedMode}
            onChange={(e) => setSelectedMode(e.target.value)}
            className="w-full bg-slate-950 border border-slate-800 rounded-lg px-2 py-1.5 text-xs text-white focus:outline-none focus:border-sky-500 cursor-pointer"
          >
            <option value="motorcycle">🏍️ Motor</option>
            <option value="car">🚗 Mobil</option>
            <option value="krl">🚆 KRL / Transit</option>
          </select>
        </div>

        <div>
          <label className="text-[10px] text-slate-400 block mb-0.5 font-medium">Gaya Nyetir</label>
          <select
            value={driverSkill}
            onChange={(e) => setDriverSkill(e.target.value)}
            className="w-full bg-slate-950 border border-slate-800 rounded-lg px-2 py-1.5 text-xs text-white focus:outline-none focus:border-sky-500 cursor-pointer"
          >
            <option value="pro">⚡ Sat-set / Pro</option>
            <option value="normal">🚙 Normal</option>
            <option value="beginner">🔰 Pemula</option>
          </select>
        </div>

        <div>
          <label className="text-[10px] text-slate-400 block mb-0.5 font-medium">Jam Berangkat</label>
          <input
            type="time"
            value={departureTime}
            onChange={(e) => setDepartureTime(e.target.value)}
            className="w-full bg-slate-950 border border-slate-800 rounded-lg px-2 py-1 text-xs text-white"
          />
        </div>

        <div>
          <label className="text-[10px] text-slate-400 block mb-0.5 font-medium">Target Tiba</label>
          <input
            type="time"
            value={targetArrivalTime}
            onChange={(e) => setTargetArrivalTime(e.target.value)}
            className="w-full bg-slate-950 border border-slate-800 rounded-lg px-2 py-1 text-xs text-white"
          />
        </div>

        <div>
          <label className="text-[10px] text-slate-400 block mb-0.5 font-medium">Hari</label>
          <select
            value={dayType}
            onChange={(e) => setDayType(e.target.value)}
            className="w-full bg-slate-950 border border-slate-800 rounded-lg px-2 py-1.5 text-xs text-white focus:outline-none focus:border-sky-500 cursor-pointer"
          >
            <option value="weekday">Hari Kerja</option>
            <option value="weekend">Akhir Pekan</option>
            <option value="holiday">Hari Libur</option>
          </select>
        </div>

        <div className="col-span-2 sm:col-span-1 lg:col-span-1 flex items-end">
          <button
            type="button"
            onClick={onAnalyze}
            disabled={loading}
            className="w-full py-1.5 bg-sky-500 hover:bg-sky-400 text-slate-950 font-bold text-xs rounded-lg shadow-md hover:shadow-sky-500/25 active:scale-[0.98] transition-all disabled:opacity-50 cursor-pointer"
          >
            {loading ? 'Menghitung...' : '⚡ Analisis DSS'}
          </button>
        </div>
      </div>
    </div>
  )
}
