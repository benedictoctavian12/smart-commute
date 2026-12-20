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
}) {
  const togglePinMode = (target) => {
    if (!setPickingTarget) return
    setPickingTarget((prev) => (prev === target ? null : target))
  }

  return (
    <div className="flex items-stretch divide-x divide-white/10">
      {/* Stacked Origin & Destination Rows separated by clean hairline */}
      <div className="flex-1 min-w-0 divide-y divide-white/[0.08]">
        {/* Row A: Asal */}
        <div
          className={`flex items-center gap-2.5 px-3 sm:px-4 py-2.5 transition-colors ${
            pickingTarget === 'origin'
              ? 'bg-emerald-500/[0.07]'
              : 'focus-within:bg-white/[0.02]'
          }`}
        >
          <span
            aria-hidden="true"
            className="w-5 h-5 rounded-full bg-emerald-500/15 border border-emerald-500/40 text-emerald-300 text-[10px] font-semibold flex items-center justify-center shrink-0"
          >
            A
          </span>

          <div className="flex-1 min-w-0">
            <label
              htmlFor="origin-input"
              className="block text-[10px] font-medium uppercase tracking-wider text-zinc-400"
            >
              Titik Asal {resolvingPin === 'origin' ? '• Mencari alamat...' : ''}
            </label>
            <input
              id="origin-input"
              type="text"
              value={originText ?? ''}
              onChange={(e) => setOriginText(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && onSearchOrigin && onSearchOrigin()}
              placeholder="Contoh: BSD City, Bandara Soetta, Monas..."
              className="w-full min-w-0 bg-transparent text-sm text-zinc-100 placeholder-zinc-600 focus:outline-none mt-0.5"
            />
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            {setPickingTarget && (
              <button
                type="button"
                onClick={() => togglePinMode('origin')}
                title="Pilih Titik Asal di Peta"
                className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-medium border transition-colors cursor-pointer ${
                  pickingTarget === 'origin'
                    ? 'bg-emerald-500 text-[#0e1013] border-emerald-400'
                    : 'bg-white/[0.03] text-zinc-300 border-white/10 hover:bg-white/[0.07] hover:text-zinc-100'
                }`}
              >
                <MapPin className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">Pin Asal</span>
              </button>
            )}
            <button
              type="button"
              onClick={onSearchOrigin}
              title="Cari Alamat Asal"
              className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-white/[0.03] hover:bg-white/[0.08] text-zinc-300 hover:text-zinc-100 text-xs font-medium border border-white/10 transition-colors cursor-pointer"
            >
              <Search className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Cari</span>
            </button>
          </div>
        </div>

        {/* Row B: Tujuan */}
        <div
          className={`flex items-center gap-2.5 px-3 sm:px-4 py-2.5 transition-colors ${
            pickingTarget === 'destination'
              ? 'bg-amber-500/[0.07]'
              : 'focus-within:bg-white/[0.02]'
          }`}
        >
          <span
            aria-hidden="true"
            className="w-5 h-5 rounded-full bg-amber-500/15 border border-amber-500/40 text-amber-300 text-[10px] font-semibold flex items-center justify-center shrink-0"
          >
            B
          </span>

          <div className="flex-1 min-w-0">
            <label
              htmlFor="dest-input"
              className="block text-[10px] font-medium uppercase tracking-wider text-zinc-400"
            >
              Titik Tujuan {resolvingPin === 'destination' ? '• Mencari alamat...' : ''}
            </label>
            <input
              id="dest-input"
              type="text"
              value={destText ?? ''}
              onChange={(e) => setDestText(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && onSearchDest && onSearchDest()}
              placeholder="Contoh: SCBD, Bundaran HI, Stasiun Bekasi..."
              className="w-full min-w-0 bg-transparent text-sm text-zinc-100 placeholder-zinc-600 focus:outline-none mt-0.5"
            />
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            {setPickingTarget && (
              <button
                type="button"
                onClick={() => togglePinMode('destination')}
                title="Pilih Titik Tujuan di Peta"
                className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-medium border transition-colors cursor-pointer ${
                  pickingTarget === 'destination'
                    ? 'bg-amber-500 text-[#0e1013] border-amber-400'
                    : 'bg-white/[0.03] text-zinc-300 border-white/10 hover:bg-white/[0.07] hover:text-zinc-100'
                }`}
              >
                <MapPin className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">Pin Tujuan</span>
              </button>
            )}
            <button
              type="button"
              onClick={onSearchDest}
              title="Cari Alamat Tujuan"
              className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-white/[0.03] hover:bg-white/[0.08] text-zinc-300 hover:text-zinc-100 text-xs font-medium border border-white/10 transition-colors cursor-pointer"
            >
              <Search className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Cari</span>
            </button>
          </div>
        </div>
      </div>

      {/* Integrated Swap Column */}
      {onSwapLocations && (
        <button
          type="button"
          onClick={onSwapLocations}
          title="Tukar Titik Asal & Tujuan"
          className="px-2.5 sm:px-3.5 bg-transparent hover:bg-white/[0.04] text-zinc-400 hover:text-zinc-100 transition-colors flex flex-col items-center justify-center gap-1 cursor-pointer shrink-0 group"
        >
          <ArrowUpDown className="w-4 h-4 transition-transform duration-200 group-hover:rotate-180" />
          <span className="text-[10px] font-medium">Tukar</span>
        </button>
      )}
    </div>
  )
}
