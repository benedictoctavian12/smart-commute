import { ArrowUpDown, MapPin, Search } from 'lucide-react'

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
      {/* Layered Dark Glass Plating Card with A -> B Connector */}
      <div className="rounded-2xl bg-slate-950/90 border border-slate-800/90 p-3 shadow-inner">
        <div className="flex items-stretch gap-2.5">
          {/* Vertical Connector A -> B */}
          <div className="flex flex-col items-center py-2 shrink-0" aria-hidden="true">
            <span className="w-5 h-5 rounded-full bg-gradient-to-br from-sky-400 to-emerald-400 text-slate-950 font-black text-[10px] flex items-center justify-center shadow-sm">
              A
            </span>
            <div className="w-[2px] flex-1 my-1 border-l-2 border-dashed border-slate-700" />
            <span className="w-5 h-5 rounded-full bg-gradient-to-br from-rose-400 to-orange-400 text-slate-950 font-black text-[10px] flex items-center justify-center shadow-sm">
              B
            </span>
          </div>

          <div className="flex-1 min-w-0 space-y-2">
            {/* Input Titik Asal */}
            <div
              className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl bg-slate-900/90 border transition-colors ${
                pickingTarget === 'origin'
                  ? 'border-sky-400 ring-1 ring-sky-400/35'
                  : 'border-slate-800 focus-within:border-sky-500'
              }`}
            >
              <div className="flex-1 min-w-0">
                <label className="block text-[9px] font-mono uppercase tracking-wider text-sky-400 font-bold">
                  Lokasi Asal {resolvingPin === 'origin' ? '• Mencari...' : ''}
                </label>
                <input
                  type="text"
                  value={originText}
                  onChange={(e) => setOriginText(e.target.value)}
                  onKeyDown={(e) => e.key === 'Enter' && onSearchOrigin && onSearchOrigin()}
                  placeholder="Ketik alamat asal..."
                  className="w-full min-w-0 bg-transparent text-xs text-white placeholder-slate-500 focus:outline-none"
                />
              </div>
              {setPickingTarget && (
                <button
                  type="button"
                  onClick={() => togglePinMode('origin')}
                  title="Pilih Titik Asal di Peta"
                  className={`inline-flex items-center gap-1 px-2 py-1.5 text-[11px] font-semibold rounded-lg border transition cursor-pointer shrink-0 ${
                    pickingTarget === 'origin'
                      ? 'bg-sky-400 text-slate-950 border-sky-300'
                      : 'bg-sky-500/10 text-sky-300 border-sky-500/30 hover:bg-sky-500/20'
                  }`}
                >
                  <MapPin className="w-3 h-3" />
                  <span>Pin</span>
                </button>
              )}
              <button
                type="button"
                onClick={onSearchOrigin}
                className="inline-flex items-center gap-1 px-2 py-1.5 bg-slate-800 hover:bg-slate-700 text-slate-200 text-[11px] font-semibold rounded-lg border border-slate-700 transition cursor-pointer shrink-0"
              >
                <Search className="w-3 h-3" />
                <span>Cari</span>
              </button>
            </div>

            {/* Input Titik Tujuan */}
            <div
              className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl bg-slate-900/90 border transition-colors ${
                pickingTarget === 'destination'
                  ? 'border-rose-400 ring-1 ring-rose-400/35'
                  : 'border-slate-800 focus-within:border-rose-500'
              }`}
            >
              <div className="flex-1 min-w-0">
                <label className="block text-[9px] font-mono uppercase tracking-wider text-rose-400 font-bold">
                  Lokasi Tujuan {resolvingPin === 'destination' ? '• Mencari...' : ''}
                </label>
                <input
                  type="text"
                  value={destText}
                  onChange={(e) => setDestText(e.target.value)}
                  onKeyDown={(e) => e.key === 'Enter' && onSearchDest && onSearchDest()}
                  placeholder="Ketik lokasi tujuan..."
                  className="w-full min-w-0 bg-transparent text-xs text-white placeholder-slate-500 focus:outline-none"
                />
              </div>
              {setPickingTarget && (
                <button
                  type="button"
                  onClick={() => togglePinMode('destination')}
                  title="Pilih Titik Tujuan di Peta"
                  className={`inline-flex items-center gap-1 px-2 py-1.5 text-[11px] font-semibold rounded-lg border transition cursor-pointer shrink-0 ${
                    pickingTarget === 'destination'
                      ? 'bg-rose-500 text-white border-rose-300'
                      : 'bg-rose-500/10 text-rose-300 border-rose-500/30 hover:bg-rose-500/20'
                  }`}
                >
                  <MapPin className="w-3 h-3" />
                  <span>Pin</span>
                </button>
              )}
              <button
                type="button"
                onClick={onSearchDest}
                className="inline-flex items-center gap-1 px-2 py-1.5 bg-slate-800 hover:bg-slate-700 text-slate-200 text-[11px] font-semibold rounded-lg border border-slate-700 transition cursor-pointer shrink-0"
              >
                <Search className="w-3 h-3" />
                <span>Cari</span>
              </button>
            </div>
          </div>

          {onSwapLocations && (
            <button
              type="button"
              onClick={onSwapLocations}
              title="Tukar Asal & Tujuan"
              className="px-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-slate-300 hover:text-sky-300 border border-slate-700/80 hover:border-sky-400/50 transition flex flex-col items-center justify-center gap-1 cursor-pointer shrink-0"
            >
              <ArrowUpDown className="w-3.5 h-3.5 text-sky-400" />
              <span className="text-[9px] font-mono font-bold">Tukar</span>
            </button>
          )}
        </div>
      </div>

      {/* Preset Lokasi Cepat jika disediakan handler */}
      {onPickPreset && (
        <div className="flex items-center gap-2 px-1 text-[10px] font-mono text-slate-400">
          <span>Preset Cepat:</span>
          <button
            type="button"
            onClick={() => onPickPreset('BINUS Anggrek')}
            className="hover:text-sky-300 underline decoration-slate-700 underline-offset-2 cursor-pointer"
          >
            BINUS Anggrek
          </button>
          <span>&bull;</span>
          <button
            type="button"
            onClick={() => onPickPreset('Citra 2 Ext')}
            className="hover:text-sky-300 underline decoration-slate-700 underline-offset-2 cursor-pointer"
          >
            Citra 2 Ext
          </button>
        </div>
      )}
    </div>
  )
}
