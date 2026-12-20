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
      className={`flex flex-wrap items-center gap-1.5 transition-opacity duration-200 ${
        disabled ? 'opacity-35 pointer-events-none select-none' : 'opacity-100'
      }`}
    >
      {routesPreview.map((r) => {
        const isSelected = r.id === selectedRouteId
        const seg = r.segments
        const stCount = seg?.stations_passed?.length || 0

        return (
          <div key={r.id} className="relative group max-w-full">
            <button
              type="button"
              disabled={disabled}
              onClick={() => !disabled && onSelectRoute && onSelectRoute(r.id)}
              className={`focus-lift px-2 sm:px-2.5 py-1 rounded-md text-[11px] sm:text-xs font-medium border flex items-center gap-1.5 sm:gap-2 max-w-full cursor-pointer ${
                isSelected
                  ? 'bg-emerald-500/15 text-emerald-200 border-emerald-500/40'
                  : 'bg-white/[0.03] text-zinc-400 border-white/10 hover:text-zinc-200 hover:bg-white/[0.06]'
              }`}
            >
              <span className="truncate max-w-[165px] sm:max-w-[180px]">
                {r.label}
              </span>
              <span
                className={`text-[10.5px] sm:text-[11px] tabular-nums shrink-0 ${
                  isSelected ? 'text-emerald-300 font-semibold' : 'text-zinc-500'
                }`}
              >
                {r.duration_minutes ?? 0} mnt
              </span>
            </button>

            {!disabled && (
              <div className="absolute right-0 top-full mt-2 hidden group-hover:flex flex-col bg-[#13161b] border border-white/15 text-zinc-100 text-[11px] p-3 rounded-lg shadow-xl min-w-[220px] pointer-events-none z-[1100]">
                <div className="font-medium text-zinc-100 pb-1.5 mb-1.5 border-b border-white/10">
                  {r.label}
                </div>
                <div className="flex justify-between text-zinc-400 py-0.5">
                  <span>Jarak total</span>
                  <strong className="text-zinc-100 tabular-nums">{r.distance_km ?? 0} km</strong>
                </div>
                <div className="flex justify-between text-zinc-400 py-0.5">
                  <span>Estimasi dasar</span>
                  <strong className="text-emerald-400 tabular-nums">
                    &plusmn;{r.duration_minutes ?? 0} menit
                  </strong>
                </div>
                {seg && (
                  <>
                    <div className="flex justify-between text-zinc-400 pt-1.5 mt-1 border-t border-white/10">
                      <span>Akses / Rel / Akhir</span>
                      <span className="tabular-nums text-zinc-200">
                        {seg.first_mile_km ?? '-'} / {seg.rail_km ?? '-'} / {seg.last_mile_km ?? '-'} km
                      </span>
                    </div>
                    {stCount > 0 && (
                      <div className="flex justify-between text-zinc-400 pt-0.5">
                        <span>Stasiun dilewati</span>
                        <strong className="text-zinc-200 tabular-nums">{stCount} stasiun</strong>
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
