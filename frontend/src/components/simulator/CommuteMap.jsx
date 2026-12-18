import { useEffect } from 'react'
import { MapContainer, TileLayer, useMap, useMapEvents } from 'react-leaflet'
import L from 'leaflet'
import { MapPin, X } from 'lucide-react'
import CockpitBar from './commutemap/CockpitBar'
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
    if (originCoords && destCoords) {
      const bounds = L.latLngBounds([originCoords, destCoords])
      if (bounds.isValid()) {
        map.fitBounds(bounds, { padding: [55, 55], maxZoom: 14, animate: true, duration: 1.0 })
        return
      }
    }
    if (centerCoords) {
      map.flyTo(centerCoords, 13, { duration: 1.2 })
    }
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
    activeFocus,
    routesPreview,
    selectedRouteId,
    onSelectRoute,
    handleSearchOrigin,
    handleSearchDest,
    handleAnalyze,
    loading,
  } = props

  const isPicking = pickingTarget === 'origin' || pickingTarget === 'destination'
  const isPickingOrigin = pickingTarget === 'origin'

  return (
    <div className="w-full flex flex-col gap-3">
      {/* 1. Cockpit Kontrol Atas */}
      <CockpitBar
        {...props}
        pickingTarget={pickingTarget}
        setPickingTarget={setPickingTarget}
        resolvingPin={resolvingPin}
        onSwapLocations={props.onSwapLocations || handleSwapLocations}
        onSearchOrigin={props.onSearchOrigin || handleSearchOrigin}
        onSearchDest={props.onSearchDest || handleSearchDest}
        onAnalyze={props.onAnalyze || handleAnalyze}
        loading={loading}
      />

      {/* 1b. Strip Status Pinpoint di LUAR frame peta (anti bertabrakan dengan RoutePills) */}
      {isPicking && (
        <div
          className={`flex items-center justify-between gap-3 px-4 py-2.5 rounded-xl border shadow-lg transition-colors ${
            isPickingOrigin
              ? 'bg-sky-950/90 border-sky-400/70'
              : 'bg-rose-950/90 border-rose-400/70'
          }`}
        >
          <div className="flex items-center gap-2.5 min-w-0">
            <span
              className={`p-1.5 rounded-lg border shrink-0 ${
                isPickingOrigin
                  ? 'bg-sky-500/20 text-sky-300 border-sky-400/50'
                  : 'bg-rose-500/20 text-rose-300 border-rose-400/50'
              }`}
            >
              <MapPin className="w-4 h-4 animate-bounce" />
            </span>
            <p className="text-xs sm:text-sm font-semibold text-white truncate">
              {isPickingOrigin
                ? 'Mode Pilih Titik Asal — klik area peta di bawah untuk meletakkan pin A'
                : 'Mode Pilih Titik Tujuan — klik area peta di bawah untuk meletakkan pin B'}
            </p>
          </div>
          <button
            type="button"
            onClick={() => setPickingTarget && setPickingTarget(null)}
            className="inline-flex items-center gap-1 px-3 py-1 rounded-lg bg-slate-900 hover:bg-slate-800 text-slate-100 text-xs font-semibold border border-slate-700 shrink-0 transition cursor-pointer"
          >
            <X className="w-3.5 h-3.5" />
            Batal
          </button>
        </div>
      )}

      {/* 2. Kanvas Peta Leaflet */}
      <div
        className={`relative w-full h-[540px] lg:h-[620px] rounded-2xl overflow-hidden border shadow-2xl bg-slate-950 transition-colors ${
          isPicking
            ? isPickingOrigin
              ? 'border-sky-400/80 ring-2 ring-sky-400/30 map-picking-cursor'
              : 'border-rose-400/80 ring-2 ring-rose-400/30 map-picking-cursor'
            : 'border-slate-800'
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

        {/* 3. Floating Route Pills (redup & nonaktif sementara saat memilih pin) */}
        <RoutePills
          routesPreview={routesPreview}
          selectedRouteId={selectedRouteId}
          onSelectRoute={onSelectRoute}
          disabled={isPicking}
        />

        {/* 4. Legend Mini */}
        <div className="absolute bottom-3 left-3 z-[1000] bg-slate-950/90 border border-slate-800 px-3 py-1 rounded-lg text-[11px] text-slate-400 flex flex-wrap items-center gap-3">
          <span className="flex items-center gap-1.5"><span className="w-2 h-2 rounded-full bg-rose-500" /> Rel Kereta / Subway</span>
          <span className="flex items-center gap-1.5"><span className="w-2 h-2 rounded-full bg-sky-400" /> Akses / Jalan Raya</span>
          <span className="flex items-center gap-1.5"><span className="w-2 h-2 rounded-full bg-emerald-400 border border-white" /> Stasiun Transit</span>
          <span className="hidden sm:inline text-slate-400">• Gunakan Pin Asal / Tujuan atau geser marker A/B</span>
        </div>
      </div>
    </div>
  )
}
