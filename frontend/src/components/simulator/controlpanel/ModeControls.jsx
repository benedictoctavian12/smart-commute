import { Compass, Gauge, Sparkles } from 'lucide-react'

export default function ModeControls({
  selectedMode,
  setSelectedMode,
  driverSkill,
  setDriverSkill,
  onAnalyze,
  loading,
}) {
  return (
    <div className="space-y-3">
      <div className="rounded-2xl bg-slate-950/90 border border-slate-800/90 p-3 grid grid-cols-2 gap-2">
        {/* Pilihan Moda */}
        <div className="space-y-1">
          <label className="text-[10px] font-mono text-slate-400 flex items-center gap-1">
            <Compass className="w-3 h-3 text-sky-400" /> Moda Kendaraan
          </label>
          <select
            value={selectedMode}
            onChange={(e) => setSelectedMode(e.target.value)}
            className="w-full bg-slate-900 border border-slate-800 hover:border-slate-700 rounded-xl px-2.5 py-1.5 text-xs text-white focus:outline-none focus:border-sky-500 transition cursor-pointer"
          >
            <option value="motorcycle">🏍️ Sepeda Motor</option>
            <option value="car">🚗 Mobil Pribadi</option>
            <option value="krl">🚆 KRL / Transit Rel</option>
          </select>
        </div>

        {/* Gaya Nyetir */}
        <div className="space-y-1">
          <label className="text-[10px] font-mono text-slate-400 flex items-center gap-1">
            <Gauge className="w-3 h-3 text-amber-400" /> Gaya Nyetir
          </label>
          <select
            value={driverSkill}
            onChange={(e) => setDriverSkill(e.target.value)}
            className="w-full bg-slate-900 border border-slate-800 hover:border-slate-700 rounded-xl px-2.5 py-1.5 text-xs text-white focus:outline-none focus:border-sky-500 transition cursor-pointer"
          >
            <option value="pro">⚡ Sat-set / Pro</option>
            <option value="normal">🚙 Normal / Rata-rata</option>
            <option value="beginner">🔰 Pemula / Santai</option>
          </select>
        </div>
      </div>

      {/* Tombol Eksekusi DSS */}
      <button
        type="button"
        onClick={onAnalyze}
        disabled={loading}
        className="w-full py-2.5 bg-gradient-to-r from-sky-400 to-emerald-400 hover:brightness-110 text-slate-950 font-extrabold text-xs rounded-xl shadow-lg shadow-sky-500/20 transition-all duration-200 hover:-translate-y-0.5 active:scale-[0.98] disabled:opacity-50 flex items-center justify-center gap-2 cursor-pointer"
      >
        {loading ? (
          <>
            <span className="w-3.5 h-3.5 border-2 border-slate-950/30 border-t-slate-950 rounded-full animate-spin" />
            Menghitung Simulasi...
          </>
        ) : (
          <>
            <Sparkles className="w-3.5 h-3.5" />
            <span>Analisis Keputusan Berangkat</span>
          </>
        )}
      </button>
    </div>
  )
}
