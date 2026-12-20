import { useCallback, useEffect, useRef, useState } from 'react'
import { MapContainer, TileLayer, useMap, useMapEvents } from 'react-leaflet'
import L from 'leaflet'
import { Lock, MapPin, Unlock, X } from 'lucide-react'
import ScrollReveal from '../three/ScrollReveal'
import ControlPanel from './ControlPanel'
import RoutePills from './commutemap/RoutePills'
import RouteLayers from './commutemap/RouteLayers'

delete L.Icon.Default.prototype._getIconUrl
L.Icon.Default.mergeOptions({
  iconRetinaUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon-2x.png',
  iconUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon.png',
  shadowUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png',
})

function MapController({ centerCoords, originCoords, destCoords, scrollZoomEnabled }) {
  const map = useMap()

  const syncViewport = useCallback(
    (animate = true) => {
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
    },
    [centerCoords, originCoords, destCoords, map]
  )

  const syncViewportRef = useRef(syncViewport)
  useEffect(() => {
    syncViewportRef.current = syncViewport
  }, [syncViewport])

  useEffect(() => {
    if (scrollZoomEnabled) {
      map.scrollWheelZoom.enable()
    } else {
      map.scrollWheelZoom.disable()
    }
  }, [map, scrollZoomEnabled])

  useEffect(() => {
    syncViewport(true)
  }, [syncViewport])

  useEffect(() => {
    const container = map.getContainer()
    let rafId = null
    let lastWidth = container?.clientWidth || 0
    let lastHeight = container?.clientHeight || 0

    const scheduleInvalidate = (shouldResync = false) => {
      if (rafId !== null) window.cancelAnimationFrame(rafId)
      rafId = window.requestAnimationFrame(() => {
        rafId = null
        map.invalidateSize({ animate: false })
        if (shouldResync) {
          syncViewportRef.current?.(false)
        }
      })
    }

    const mountTimer = window.setTimeout(() => {
      map.invalidateSize({ animate: false })
    }, 150)

    let resizeObserver = null
    if (typeof ResizeObserver !== 'undefined' && container) {
      resizeObserver = new ResizeObserver((entries) => {
        const entry = entries[0]
        const nextWidth = Math.round(entry?.contentRect?.width ?? container.clientWidth)
        const nextHeight = Math.round(entry?.contentRect?.height ?? container.clientHeight)
        if (nextWidth === lastWidth && nextHeight === lastHeight) return

        const becameVisible =
          (lastWidth === 0 || lastHeight === 0) && nextWidth > 0 && nextHeight > 0
        lastWidth = nextWidth
        lastHeight = nextHeight

        if (nextWidth > 0 && nextHeight > 0) {
          scheduleInvalidate(becameVisible)
        }
      })
      resizeObserver.observe(container)
    }

    const handleWindowResize = () => {
      scheduleInvalidate(true)
    }
    window.addEventListener('resize', handleWindowResize)
    window.addEventListener('orientationchange', handleWindowResize)

    return () => {
      window.clearTimeout(mountTimer)
      if (rafId !== null) window.cancelAnimationFrame(rafId)
      if (resizeObserver) resizeObserver.disconnect()
      window.removeEventListener('resize', handleWindowResize)
      window.removeEventListener('orientationchange', handleWindowResize)
    }
  }, [map])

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

  // Default false agar scroll halaman long-scroll tidak bentrok dengan zoom roda mouse peta
  const [scrollZoomEnabled, setScrollZoomEnabled] = useState(false)

  const isPicking = pickingTarget === 'origin' || pickingTarget === 'destination'
  const isPickingOrigin = pickingTarget === 'origin'

  const activeRoute =
    routesPreview?.find((r) => r.id === selectedRouteId) || routesPreview?.[0] || null

  return (
    <div className="w-full flex flex-col gap-4">
      {/* 1. Blok Input Terstruktur Tunggal (Slide-In Ringan, Peta Tetap Stabil) */}
      <ScrollReveal variant="slide-left">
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
      </ScrollReveal>

      {/* 2. Frame Peta Ramping Terpadu + Panel Vertikal 3 Model ML (Desktop 1 Layar, <lg Vertikal) */}
      <div
        className={
          sidePanel
            ? 'grid grid-cols-1 lg:grid-cols-[minmax(0,1fr)_288px] gap-4 items-stretch'
            : 'w-full'
        }
      >
        <div
          className={`min-w-0 rounded-xl bg-[#13161b] border overflow-hidden flex flex-col transition-colors ${
            isPicking
              ? isPickingOrigin
                ? 'border-emerald-500/60'
                : 'border-amber-500/60'
              : 'border-white/10'
          }`}
        >
          {/* Dedicated Map Toolbar Header (Status Rute Aktif + Pilihan Jalur + Toggle Wheel Zoom) */}
          <div className="shrink-0 px-3 sm:px-4 py-2 sm:py-2.5 border-b border-white/10 flex flex-wrap items-center justify-between gap-2 sm:gap-2.5 bg-[#101318]">
            <div className="flex items-center gap-2 min-w-0 max-w-full text-xs">
              <span className="relative flex h-2 w-2 shrink-0">
                <span className="animate-live-breath absolute inline-flex h-full w-full rounded-full bg-emerald-400" />
                <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500" />
              </span>
              {activeRoute ? (
                <div className="flex flex-wrap items-center gap-x-1.5 sm:gap-x-2 gap-y-0.5 min-w-0">
                  <span className="text-zinc-200 font-medium truncate max-w-[210px] sm:max-w-[290px]">
                    {activeRoute.label}
                  </span>
                  <span className="text-zinc-600">&bull;</span>
                  <span className="text-zinc-400 tabular-nums shrink-0">
                    {activeRoute.distance_km ?? 0} km
                  </span>
                  <span className="text-zinc-600">&bull;</span>
                  <span className="text-emerald-400 font-medium tabular-nums shrink-0">
                    &plusmn;{activeRoute.duration_minutes ?? 0} mnt
                  </span>
                </div>
              ) : (
                <span className="text-zinc-400">Menyiapkan pratinjau jalur...</span>
              )}
            </div>

            <div className="flex items-center gap-2 flex-wrap max-w-full">
              <RoutePills
                routesPreview={routesPreview}
                selectedRouteId={selectedRouteId}
                onSelectRoute={onSelectRoute}
                disabled={isPicking}
              />

              <button
                type="button"
                onClick={() => setScrollZoomEnabled((prev) => !prev)}
                aria-pressed={scrollZoomEnabled}
                title={
                  scrollZoomEnabled
                    ? 'Nonaktifkan scroll-zoom peta agar gulir halaman mulus'
                    : 'Aktifkan scroll-zoom peta dengan roda mouse'
                }
                className={`hidden sm:inline-flex items-center gap-1 px-2 py-1 rounded-md border text-[10.5px] font-medium transition-colors cursor-pointer ${
                  scrollZoomEnabled
                    ? 'bg-emerald-500/15 border-emerald-500/35 text-emerald-300'
                    : 'bg-white/[0.03] hover:bg-white/[0.07] border-white/10 text-zinc-400 hover:text-zinc-200'
                }`}
              >
                {scrollZoomEnabled ? (
                  <Unlock className="w-3 h-3 shrink-0" />
                ) : (
                  <Lock className="w-3 h-3 shrink-0" />
                )}
                <span>Scroll Zoom</span>
              </button>
            </div>
          </div>

          {/* Dedicated Mode Pilih Titik Banner */}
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
                      ? 'Klik titik pada peta untuk memilih lokasi Asal (A).'
                      : 'Klik titik pada peta untuk memilih lokasi Tujuan (B).'}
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

          {/* Kanvas Peta Leaflet (Tinggi eksplisit di mobile/tablet, fleksibel di desktop) */}
          <div
            className={`relative w-full min-h-[340px] h-[48svh] sm:h-[420px] lg:min-h-[420px] lg:flex-1 lg:h-auto flex-none bg-[#0e1013] ${
              isPicking ? 'map-picking-cursor' : ''
            }`}
          >
            <div className="absolute inset-0">
              <MapContainer
                center={originCoords || [-6.1754, 106.8272]}
                zoom={12}
                scrollWheelZoom={false}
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
                  scrollZoomEnabled={scrollZoomEnabled}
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
          </div>

          {/* Clean Frame Footer Legend */}
          <div className="shrink-0 px-3 sm:px-4 py-2 border-t border-white/10 bg-[#101318] flex flex-wrap items-center justify-between gap-2 text-[11px] text-zinc-400">
            <div className="flex flex-wrap items-center gap-3.5">
              <span className="inline-flex items-center gap-1.5">
                <span className="w-2 h-2 rounded-full bg-emerald-400" />
                Jalan
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="w-2 h-2 rounded-full bg-amber-400" />
                Rel KRL
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="w-2 h-2 rounded-full bg-zinc-200 border border-zinc-600" />
                Stasiun
              </span>
            </div>
            <span className="text-zinc-500">
              Geser pin A/B atau gunakan tombol + / &minus; untuk zoom
            </span>
          </div>
        </div>

        {sidePanel && (
          <ScrollReveal variant="slide-right" delay={70} className="min-w-0 h-full">
            {sidePanel}
          </ScrollReveal>
        )}
      </div>
    </div>
  )
}
