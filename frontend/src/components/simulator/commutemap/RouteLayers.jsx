import React from 'react'
import L from 'leaflet'
import { Marker, Popup, Polyline, CircleMarker, Tooltip } from 'react-leaflet'

function createPinIcon(label, bgGradient, borderColor) {
  return L.divIcon({
    className: 'custom-pin-marker',
    html: `<div style="display:flex;flex-direction:column;align-items:center;transform:translate(-50%,-100%);">
      <div style="width:28px;height:28px;border-radius:9999px;background:${bgGradient};border:2px solid ${borderColor};color:#020617;font-weight:800;font-size:12px;display:flex;align-items:center;justify-content:center;box-shadow:0 6px 16px rgba(2,6,23,0.75);">${label}</div>
      <div style="width:2px;height:8px;background:${borderColor};"></div>
    </div>`,
    iconSize: [0, 0],
    iconAnchor: [0, 0],
    popupAnchor: [0, -34],
  })
}

const ORIGIN_PIN_ICON = createPinIcon('A', 'linear-gradient(135deg,#38bdf8,#34d399)', '#e0f2fe')
const DEST_PIN_ICON = createPinIcon('B', 'linear-gradient(135deg,#fb7185,#f97316)', '#ffe4e6')

export default function RouteLayers({
  originCoords,
  destCoords,
  originText,
  destText,
  pickingTarget = null,
  routesPreview = [],
  selectedRouteId = 0,
  onSelectRoute,
  onPickLocation,
}) {
  const isPicking = pickingTarget === 'origin' || pickingTarget === 'destination'
  const handleRouteClick = (routeId) => {
    if (!isPicking && onSelectRoute) {
      onSelectRoute(routeId)
    }
  }
  // Urutkan agar rute yang sedang dipilih digambar paling atas (terakhir)
  const sortedRoutes = [...routesPreview].sort((a, b) => {
    if (a.id === selectedRouteId) return 1
    if (b.id === selectedRouteId) return -1
    return 0
  })

  return (
    <>
      {originCoords && (
        <Marker
          position={originCoords}
          icon={ORIGIN_PIN_ICON}
          draggable={true}
          eventHandlers={{
            dragend: (e) => {
              const ll = e.target.getLatLng()
              if (onPickLocation) onPickLocation('origin', [ll.lat, ll.lng])
            },
          }}
        >
          <Tooltip direction="top" offset={[0, -36]} permanent className="!bg-slate-950/90 !text-sky-300 !border-sky-500/50 !text-[10px] !font-mono !font-bold !px-2 !py-0.5 !rounded-md">
            Asal
          </Tooltip>
          <Popup>
            <div className="text-xs font-sans space-y-1">
              <span className="font-bold text-sky-400">📍 Titik Asal (A)</span>
              <div className="text-slate-200">{originText}</div>
              <div className="text-[10px] text-slate-400">Geser pin di peta untuk penyesuaian halus</div>
            </div>
          </Popup>
        </Marker>
      )}

      {destCoords && (
        <Marker
          position={destCoords}
          icon={DEST_PIN_ICON}
          draggable={true}
          eventHandlers={{
            dragend: (e) => {
              const ll = e.target.getLatLng()
              if (onPickLocation) onPickLocation('destination', [ll.lat, ll.lng])
            },
          }}
        >
          <Tooltip direction="top" offset={[0, -36]} permanent className="!bg-slate-950/90 !text-rose-300 !border-rose-500/50 !text-[10px] !font-mono !font-bold !px-2 !py-0.5 !rounded-md">
            Tujuan
          </Tooltip>
          <Popup>
            <div className="text-xs font-sans space-y-1">
              <span className="font-bold text-rose-400">🎯 Titik Tujuan (B)</span>
              <div className="text-slate-200">{destText}</div>
              <div className="text-[10px] text-slate-400">Geser pin di peta untuk penyesuaian halus</div>
            </div>
          </Popup>
        </Marker>
      )}

      {sortedRoutes.map((route) => {
        const isSelected = route.id === selectedRouteId

        if (route.mode_type === 'krl' && route.segments) {
          const seg = route.segments
          const stations = seg.stations_passed && seg.stations_passed.length > 0
            ? seg.stations_passed
            : [
                ...(seg.origin_station_coords ? [{ name: seg.origin_station, lat: seg.origin_station_coords[0], lng: seg.origin_station_coords[1], role: 'origin' }] : []),
                ...(seg.dest_station_coords ? [{ name: seg.dest_station, lat: seg.dest_station_coords[0], lng: seg.dest_station_coords[1], role: 'destination' }] : [])
              ]

          return (
            <React.Fragment key={route.id}>
              {/* 1. First-Mile: Titik Asal menuju Stasiun Keberangkatan */}
              {Array.isArray(seg.first_mile) && seg.first_mile.length > 0 && (
                <Polyline
                  positions={seg.first_mile}
                  pathOptions={{
                    color: isSelected ? '#38bdf8' : '#64748b',
                    weight: isSelected ? 4.5 : 3,
                    dashArray: '6, 8',
                    opacity: isSelected ? 0.95 : 0.35
                  }}
                  eventHandlers={{
                    click: () => handleRouteClick(route.id)
                  }}
                >
                  <Popup>
                    <div className="text-xs font-sans">
                      <strong className="text-sky-500">🚶/🛵 Akses Awal ke Stasiun</strong><br />
                      Tujuan: <strong>{seg.origin_station || '-'}</strong><br />
                      {seg.first_mile_km ? `Jarak Akses: ${seg.first_mile_km} km` : ''}
                    </div>
                  </Popup>
                </Polyline>
              )}

              {/* 2. Jalur Rel Kereta / KRL / Subway / Metro Nyata */}
              {Array.isArray(seg.rail) && seg.rail.length > 0 && (
                <Polyline
                  positions={seg.rail}
                  pathOptions={{
                    color: isSelected ? (route.color || '#f43f5e') : '#475569',
                    weight: isSelected ? 6.5 : 3.5,
                    opacity: isSelected ? 1.0 : 0.35
                  }}
                  eventHandlers={{
                    click: () => handleRouteClick(route.id)
                  }}
                >
                  <Popup>
                    <div className="text-xs font-sans space-y-1">
                      <div>
                        <strong className="text-rose-500">🚆 Jalur Rel: {seg.origin_station || '-'} ➔ {seg.dest_station || '-'}</strong>
                      </div>
                      <div>
                        Jarak Rel: <strong>{seg.rail_km ?? route.distance_km ?? 0} km</strong> • Total: <strong>±{route.duration_minutes ?? 0} menit</strong>
                      </div>
                      {stations.length > 2 && (
                        <div className="text-[11px] text-slate-600 pt-1 border-t border-slate-200 max-w-[240px]">
                          <strong>Melewati {stations.length} Stasiun:</strong><br />
                          {stations.map((s) => s.name).join(' ➔ ')}
                        </div>
                      )}
                    </div>
                  </Popup>
                </Polyline>
              )}

              {/* 3. Last-Mile: Stasiun Tujuan menuju Titik Akhir */}
              {Array.isArray(seg.last_mile) && seg.last_mile.length > 0 && (
                <Polyline
                  positions={seg.last_mile}
                  pathOptions={{
                    color: isSelected ? '#10b981' : '#64748b',
                    weight: isSelected ? 4.5 : 3,
                    dashArray: '6, 8',
                    opacity: isSelected ? 0.95 : 0.35
                  }}
                  eventHandlers={{
                    click: () => handleRouteClick(route.id)
                  }}
                >
                  <Popup>
                    <div className="text-xs font-sans">
                      <strong className="text-emerald-600">🚶/🛵 Akses Akhir dari Stasiun</strong><br />
                      Dari: <strong>{seg.dest_station || '-'}</strong> ke Titik Tujuan<br />
                      {seg.last_mile_km ? `Jarak Akses: ${seg.last_mile_km} km` : ''}
                    </div>
                  </Popup>
                </Polyline>
              )}

              {/* 4. Titik-Titik Stasiun (Awal, Transit yang Dilewati, dan Akhir) */}
              {isSelected && stations
                .filter((st) => Number.isFinite(Number(st?.lat)) && Number.isFinite(Number(st?.lng)))
                .map((st, idx) => {
                const isOriginSt = st.role === 'origin' || idx === 0
                const isDestSt = st.role === 'destination' || idx === stations.length - 1
                const isEndpoint = isOriginSt || isDestSt

                return (
                  <CircleMarker
                    key={`${route.id}-st-${idx}-${st.name}`}
                    center={[st.lat, st.lng]}
                    radius={isEndpoint ? 7 : 4.5}
                    pathOptions={{
                      fillColor: isOriginSt ? '#0ea5e9' : (isDestSt ? '#10b981' : '#0f172a'),
                      color: isEndpoint ? '#ffffff' : '#f43f5e',
                      weight: isEndpoint ? 2.5 : 2,
                      fillOpacity: 1.0
                    }}
                  >
                    <Popup>
                      <div className="text-xs font-sans">
                        <span className="font-bold text-rose-500">
                          {isOriginSt
                            ? '🚉 Stasiun Keberangkatan'
                            : isDestSt
                              ? '🚉 Stasiun Kedatangan'
                              : `🚉 Stasiun Dilewati (#${idx})`}
                        </span>
                        <br />
                        <strong>{st.name}</strong>
                      </div>
                    </Popup>
                  </CircleMarker>
                )
              })}
            </React.Fragment>
          )
        }

        if (!Array.isArray(route.coordinates) || route.coordinates.length === 0) {
          return null
        }

        return (
          <Polyline
            key={route.id}
            positions={route.coordinates}
            pathOptions={{
              color: isSelected ? (route.color || '#38bdf8') : '#475569',
              weight: isSelected ? 6 : 3.5,
              opacity: isSelected ? 0.95 : 0.4,
              dashArray: isSelected ? null : '5, 8'
            }}
            eventHandlers={{
              click: () => handleRouteClick(route.id)
            }}
          >
            <Popup>
              <div className="text-xs font-sans">
                <strong>{route.label || 'Rute'}</strong><br />
                Jarak: {route.distance_km ?? 0} km<br />
                Durasi: &plusmn;{route.duration_minutes ?? 0} menit
              </div>
            </Popup>
          </Polyline>
        )
      })}
    </>
  )
}
