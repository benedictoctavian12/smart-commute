import { ArrowUpDown, MapPin } from 'lucide-react'

export default function LocationInputs({
  originText,
  setOriginText,
  destText,
  setDestText,
  pickingTarget,
  setPickingTarget,
  resolvingPin,
  onSwapLocations,
  onSearchOrigin,
  onSearchDest,
  onPickPreset,
}) {
  const togglePinMode = (target) => {
    if (!setPickingTarget) return
    setPickingTarget((prev) => (prev === target ? null : target))
  }

  return (
    <div className="space-y-2.5">
      {/* Input Titik Asal */}
      <div className="space-y-1">
        <div className="flex items-center justify-between">
          <label className="text-[11px] font-medium text-slate-400 flex items-center gap-1.5">
            <span className="text-sky-400">📍</span> Lokasi Asal (Kos / Rumah)
          </label>
          {resolvingPin === 'origin' && (
            <span className="text-[10px] font-mono text-sky-400 animate-pulse">Mencari alamat...</span>
          )}
        </div>
        <div className="flex gap-1.5">
          <input
            type="text"
            value={originText}
            onChange={(e) => setOriginText(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && onSearchOrigin && onSearchOrigin()}
            placeholder="Ketik alamat asal..."
            className="flex-1 min-w-0 bg-slate-950/80 border border-slate-700/80 rounded-xl px-3 py-1.5 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-sky-500 transition-colors"
          />
          {setPickingTarget && (
            <button
              type="button"
              onClick={() => togglePinMode('origin')}
              title="Pilih Titik Asal di Peta"
              className={`inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-semibold rounded-xl border transition cursor-pointer ${
                pickingTarget === 'origin'
                  ? 'bg-sky-500 text-slate-950 border-sky-300'
                  : 'bg-sky-500/10 text-sky-300 border-sky-500/30 hover:bg-sky-500/20'
              }`}
            >
              <MapPin className="w-3.5 h-3.5" />
              <span>Pin</span>
            </button>
          )}
          <button
            type="button"
            onClick={onSearchOrigin}
            className="px-3 py-1.5 bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-semibold rounded-xl border border-slate-700 transition cursor-pointer"
          >
            Cari
          </button>
        </div>
      </div>

      {/* Tombol Tukar Asal ↔ Tujuan */}
      {onSwapLocations && (
        <div className="flex justify-center">
          <button
            type="button"
            onClick={onSwapLocations}
            className="inline-flex items-center gap-1.5 px-3 py-1 rounded-lg bg-slate-950/80 hover:bg-slate-800 text-slate-300 hover:text-white text-[11px] font-semibold border border-slate-800 transition cursor-pointer"
          >
            <ArrowUpDown className="w-3 h-3 text-sky-400" />
            <span>Tukar Asal &amp; Tujuan</span>
          </button>
        </div>
      )}

      {/* Input Titik Tujuan */}
      <div className="space-y-1">
        <div className="flex items-center justify-between">
          <label className="text-[11px] font-medium text-slate-400 flex items-center gap-1.5">
            <span className="text-rose-400">🎯</span> Lokasi Tujuan (Kampus / Kantor)
          </label>
          {resolvingPin === 'destination' && (
            <span className="text-[10px] font-mono text-rose-400 animate-pulse">Mencari alamat...</span>
          )}
        </div>
        <div className="flex gap-1.5">
          <input
            type="text"
            value={destText}
            onChange={(e) => setDestText(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && onSearchDest && onSearchDest()}
            placeholder="Ketik lokasi tujuan..."
            className="flex-1 min-w-0 bg-slate-950/80 border border-slate-700/80 rounded-xl px-3 py-1.5 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-rose-500 transition-colors"
          />
          {setPickingTarget && (
            <button
              type="button"
              onClick={() => togglePinMode('destination')}
              title="Pilih Titik Tujuan di Peta"
              className={`inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-semibold rounded-xl border transition cursor-pointer ${
                pickingTarget === 'destination'
                  ? 'bg-rose-500 text-white border-rose-300'
                  : 'bg-rose-500/10 text-rose-300 border-rose-500/30 hover:bg-rose-500/20'
              }`}
            >
              <MapPin className="w-3.5 h-3.5" />
              <span>Pin</span>
            </button>
          )}
          <button
            type="button"
            onClick={onSearchDest}
            className="px-3 py-1.5 bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-semibold rounded-xl border border-slate-700 transition cursor-pointer"
          >
            Cari
          </button>
        </div>
      </div>

      {/* Preset Lokasi Cepat jika disediakan handler */}
      {onPickPreset && (
        <div className="flex items-center gap-2 pt-1 text-[10px] text-slate-400">
          <span>Preset Cepat:</span>
          <button
            type="button"
            onClick={() => onPickPreset('BINUS Anggrek')}
            className="hover:text-sky-400 underline decoration-slate-600 underline-offset-2 cursor-pointer"
          >
            BINUS Anggrek
          </button>
          <span>&bull;</span>
          <button
            type="button"
            onClick={() => onPickPreset('Citra 2 Ext')}
            className="hover:text-sky-400 underline decoration-slate-600 underline-offset-2 cursor-pointer"
          >
            Citra 2 Ext
          </button>
        </div>
      )}
    </div>
  )
}
