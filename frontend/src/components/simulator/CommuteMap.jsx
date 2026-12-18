import { useEffect } from 'react'
import { MapContainer, TileLayer, useMap, useMapEvents } from 'react-leaflet'
import L from 'leaflet'
import { MapPin, X } from 'lucide-react'
import ControlPanel from './ControlPanel'
import RoutePills from './commutemap/RoutePills'
import RouteLayers from './commutemap/RouteLayers'

delete L.Icon.Default.prototype._getIconUrl
L.Icon.Default.mergeOptions({
  iconRetinaUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon-2x.png',
  iconUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon.png',
  shadowUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png',
})

function MapController({ centerCoords, originCoords, destCoords }) {
  const map = useMap()

  useEffect(() => {
    const syncViewport = (animate = true) => {
      if (originCoords && destCoords) {
        const bounds = L.latLngBounds([originCoords, destCoords])
        if (bounds.isValid()) {
          map.fitBounds(bounds, {
            padding: [55, 55],
            maxZoom: 14,
            animate,
            duration: animate ? 0.9 : 0,
          })
          return
        }
      }
      if (centerCoords) {
        map.flyTo(centerCoords, 13, { duration: animate ? 1.0 : 0 })
      }
    }

    syncViewport(true)

    const handleResize = () => {
      map.invalidateSize()
      syncViewport(false)
    }
    window.addEventListener('resize', handleResize)
    return () => window.removeEventListener('resize', handleResize)
  }, [centerCoords, originCoords, destCoords, map])

  return null
}

function MapPicker({ pickingTarget, onPickLocation }) {
  useMapEvents({
    click(e) {
      if (pickingTarget !== 'origin' && pickingTarget !== 'destination') return
      if (onPickLocation) {
        onPickLocation(pickingTarget, [e.latlng.lat, e.latlng.lng])
      }
    },
  })
  return null
}

export default function CommuteMap(props) {
  const {
    originCoords,
    destCoords,
    pickingTarget,
    setPickingTarget,
    resolvingPin,
    handlePickLocation,
    handleSwapLocations,
    handleApplyPreset,
    activeFocus,
    routesPreview,
    selectedRouteId,
    onSelectRoute,
    handleSearchOrigin,
    handleSearchDest,
    handleAnalyze,
    loading,
    sidePanel = null,
  } = props

  const isPicking = pickingTarget === 'origin' || pickingTarget === 'destination'
  const isPickingOrigin = pickingTarget === 'origin'

  const activeRoute =
    routesPreview?.find((r) => r.id === selectedRouteId) || routesPreview?.[0] || null

  return (
    <div className="w-full flex flex-col gap-4">
      {/* 1. Blok Input Terstruktur Tunggal */}
      <ControlPanel
        {...props}
        pickingTarget={pickingTarget}
        setPickingTarget={setPickingTarget}
        resolvingPin={resolvingPin}
        onSwapLocations={props.onSwapLocations || handleSwapLocations}
        onApplyPreset={props.onApplyPreset || handleApplyPreset}
        onSearchOrigin={props.onSearchOrigin || handleSearchOrigin}
        onSearchDest={props.onSearchDest || handleSearchDest}
        onAnalyze={props.onAnalyze || handleAnalyze}
        loading={loading}
      />

      {/* 2. Frame Peta Ramping Terpadu + Panel Vertikal 3 Model ML (Desktop 1 Layar) */}
      <div
        className={
          sidePanel
            ? 'grid grid-cols-1 lg:grid-cols-[minmax(0,1fr)_288px] gap-4 items-stretch'
            : 'w-full'
        }
      >
        <div
          className={`rounded-xl bg-[#13161b] border overflow-hidden flex flex-col transition-colors ${
            isPicking
              ? isPickingOrigin
                ? 'border-emerald-500/60'
                : 'border-amber-500/60'
              : 'border-white/10'
          }`}
        >
          {/* Dedicated Map Toolbar Header (Status Rute Aktif + Pilihan Jalur) */}
          <div className="px-4 py-2.5 border-b border-white/10 flex flex-wrap items-center justify-between gap-3 bg-[#101318]">
            <div className="flex items-center gap-2.5 min-w-0 text-xs">
              <span className="relative flex h-2 w-2 shrink-0">
                <span className="animate-live-breath absolute inline-flex h-full w-full rounded-full bg-emerald-400" />
                <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500" />
              </span>
              {activeRoute ? (
                <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 min-w-0">
                  <span className="text-zinc-200 font-medium truncate max-w-[220px] sm:max-w-[320px]">
                    {activeRoute.label}
                  </span>
                  <span className="text-zinc-600">&bull;</span>
                  <span className="text-zinc-400 tabular-nums">
                    {activeRoute.distance_km ?? 0} km
                  </span>
                  <span className="text-zinc-600">&bull;</span>
                  <span className="text-emerald-400 font-medium tabular-nums">
                    &plusmn;{activeRoute.duration_minutes ?? 0} mnt
                  </span>
                </div>
              ) : (
                <span className="text-zinc-400">Menyiapkan pratinjau jalur peta...</span>
              )}
            </div>

            {/* Pilihan Rute Alternatif di dalam Toolbar Header (tidak menabrak peta/banner) */}
            <RoutePills
              routesPreview={routesPreview}
              selectedRouteId={selectedRouteId}
              onSelectRoute={onSelectRoute}
              disabled={isPicking}
            />
          </div>

          {/* Dedicated Mode Pilih Titik Banner (Smooth Expand/Collapse di atas kanvas peta) */}
          <div className="disclosure-grid" data-open={isPicking ? 'true' : 'false'}>
            <div className="disclosure-inner">
              <div
                className={`px-4 py-2.5 border-b flex items-center justify-between gap-3 ${
                  isPickingOrigin
                    ? 'bg-emerald-500/10 border-emerald-500/25'
                    : 'bg-amber-500/10 border-amber-500/25'
                }`}
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  <MapPin
                    className={`w-4 h-4 shrink-0 ${
                      isPickingOrigin ? 'text-emerald-400' : 'text-amber-400'
                    }`}
                  />
                  <p className="text-xs font-medium text-zinc-100 truncate">
                    {isPickingOrigin
                      ? 'Mode Pilih Titik Asal aktif — klik titik pada peta di bawah untuk meletakkan pin A.'
                      : 'Mode Pilih Titik Tujuan aktif — klik titik pada peta di bawah untuk meletakkan pin B.'}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setPickingTarget && setPickingTarget(null)}
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-[#13161b] hover:bg-[#1c2129] text-zinc-200 text-xs font-medium border border-white/15 shrink-0 transition-colors cursor-pointer"
                >
                  <X className="w-3.5 h-3.5" />
                  <span>Batal</span>
                </button>
              </div>
            </div>
          </div>

          {/* Kanvas Peta Leaflet (Touch-Isolated dari Card-Swap) */}
          <div
            data-no-card-swap="true"
            className={`relative w-full h-[340px] sm:h-[400px] lg:h-[420px] flex-1 bg-[#0e1013] touch-none ${
              isPicking ? 'map-picking-cursor' : ''
            }`}
          >
            <MapContainer
              center={originCoords || [-6.1754, 106.8272]}
              zoom={12}
              scrollWheelZoom={true}
              className="w-full h-full z-0"
            >
              <TileLayer
                attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
                url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
                className="map-tiles-dark"
              />
              <MapController
                centerCoords={activeFocus}
                originCoords={originCoords}
                destCoords={destCoords}
              />
              <MapPicker
                pickingTarget={pickingTarget}
                onPickLocation={props.onPickLocation || handlePickLocation}
              />
              <RouteLayers
                {...props}
                onPickLocation={props.onPickLocation || handlePickLocation}
              />
            </MapContainer>
          </div>

          {/* Clean Frame Footer Legend (di luar peta agar tidak menutup kanvas) */}
          <div className="px-4 py-2 border-t border-white/10 bg-[#101318] flex flex-wrap items-center justify-between gap-2 text-[11px] text-zinc-400">
            <div className="flex flex-wrap items-center gap-4">
              <span className="inline-flex items-center gap-1.5">
                <span className="w-2 h-2 rounded-full bg-emerald-400" />
                Jalan &amp; Akses
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="w-2 h-2 rounded-full bg-amber-400" />
                Jalur Rel KRL
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="w-2 h-2 rounded-full bg-zinc-200 border border-zinc-600" />
                Stasiun Transit
              </span>
            </div>
            <span className="text-zinc-500">
              Geser marker A atau B langsung di peta untuk penyesuaian titik
            </span>
          </div>
        </div>

        {sidePanel && <div className="min-w-0">{sidePanel}</div>}
      </div>
    </div>
  )
}
