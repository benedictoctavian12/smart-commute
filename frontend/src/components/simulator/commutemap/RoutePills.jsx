export default function RoutePills({
  routesPreview = [],
  selectedRouteId = 0,
  onSelectRoute,
  disabled = false,
}) {
  if (!routesPreview.length) return null

  return (
    <div
      aria-hidden={disabled}
      className={`absolute top-3 right-3 z-[1000] flex flex-wrap gap-2 max-w-[85%] justify-end transition-opacity duration-200 ${
        disabled ? 'opacity-20 pointer-events-none select-none' : 'opacity-100'
      }`}
    >
      {routesPreview.map((r) => {
        const isSelected = r.id === selectedRouteId
        const seg = r.segments
        const stCount = seg?.stations_passed?.length || 0

        return (
          <div key={r.id} className="relative group">
            <button
              type="button"
              disabled={disabled}
              onClick={() => !disabled && onSelectRoute && onSelectRoute(r.id)}
              className={`px-3 py-1.5 rounded-xl text-xs font-medium transition-all shadow-lg flex items-center gap-2 border cursor-pointer ${
                isSelected
                  ? 'bg-sky-500/95 text-slate-950 font-bold border-sky-400 ring-2 ring-sky-400/30'
                  : 'bg-slate-900/90 text-slate-300 border-slate-700/70 hover:bg-slate-800 hover:border-slate-600'
              }`}
            >
              <span className="truncate max-w-[160px] sm:max-w-[220px] group-hover:max-w-[320px] transition-all duration-300">
                {r.label}
              </span>
              <span
                className={`text-[10px] font-mono px-1.5 py-0.5 rounded ${
                  isSelected ? 'bg-slate-950 text-sky-400 font-bold' : 'bg-slate-800 text-slate-400'
                }`}
              >
                {r.duration_minutes ?? 0}m
              </span>
            </button>

            {/* Tooltip Hover */}
            {!disabled && (
              <div className="absolute right-0 top-full mt-2 hidden group-hover:flex flex-col bg-slate-950/95 border border-slate-700/80 text-slate-100 text-[11px] p-2.5 rounded-xl shadow-2xl min-w-[230px] pointer-events-none z-[1100]">
                <div className="font-semibold text-sky-300 mb-1 border-b border-slate-800 pb-1">
                  {r.label}
                </div>
                <div className="flex justify-between text-slate-300 text-[10px] pt-0.5">
                  <span>Jarak Total:</span>
                  <strong className="text-white font-mono">{r.distance_km ?? 0} km</strong>
                </div>
                <div className="flex justify-between text-slate-300 text-[10px] pt-0.5">
                  <span>Estimasi:</span>
                  <strong className="text-emerald-400 font-mono">&plusmn;{r.duration_minutes ?? 0} menit</strong>
                </div>
                {seg && (
                  <>
                    <div className="flex justify-between text-slate-400 text-[10px] pt-1 mt-1 border-t border-slate-800/80">
                      <span>Akses Awal &rarr; Rel &rarr; Akhir:</span>
                      <span className="font-mono text-slate-200">
                        {seg.first_mile_km ?? '-'} / {seg.rail_km ?? '-'} / {seg.last_mile_km ?? '-'} km
                      </span>
                    </div>
                    {stCount > 0 && (
                      <div className="flex justify-between text-slate-400 text-[10px] pt-0.5">
                        <span>Stasiun Dilewati:</span>
                        <strong className="text-rose-400 font-mono">{stCount} stasiun</strong>
                      </div>
                    )}
                  </>
                )}
              </div>
            )}
          </div>
        )
      })}
    </div>
  )
}
