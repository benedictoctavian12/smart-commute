import React from 'react'
import { Marker, Popup, Polyline, CircleMarker } from 'react-leaflet'

export default function RouteLayers({
  originCoords,
  destCoords,
  originText,
  destText,
  routesPreview = [],
  selectedRouteId = 0,
  onSelectRoute
}) {
  // Urutkan agar rute yang sedang dipilih digambar paling atas (terakhir)
  const sortedRoutes = [...routesPreview].sort((a, b) => {
    if (a.id === selectedRouteId) return 1
    if (b.id === selectedRouteId) return -1
    return 0
  })

  return (
    <>
      {originCoords && (
        <Marker position={originCoords}>
          <Popup>
            <div className="text-xs font-sans">
              <span className="font-bold text-sky-400">📍 Titik Asal</span><br />{originText}
            </div>
          </Popup>
        </Marker>
      )}

      {destCoords && (
        <Marker position={destCoords}>
          <Popup>
            <div className="text-xs font-sans">
              <span className="font-bold text-rose-400">🎯 Titik Tujuan</span><br />{destText}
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
              <Polyline
                positions={seg.first_mile}
                pathOptions={{
                  color: isSelected ? '#38bdf8' : '#64748b',
                  weight: isSelected ? 4.5 : 3,
                  dashArray: '6, 8',
                  opacity: isSelected ? 0.95 : 0.35
                }}
                eventHandlers={{
                  click: () => onSelectRoute && onSelectRoute(route.id)
                }}
              >
                <Popup>
                  <div className="text-xs font-sans">
                    <strong className="text-sky-500">🚶/🛵 Akses Awal ke Stasiun</strong><br />
                    Tujuan: <strong>{seg.origin_station}</strong><br />
                    {seg.first_mile_km ? `Jarak Akses: ${seg.first_mile_km} km` : ''}
                  </div>
                </Popup>
              </Polyline>

              {/* 2. Jalur Rel Kereta / KRL / Subway / Metro Nyata */}
              <Polyline
                positions={seg.rail}
                pathOptions={{
                  color: isSelected ? (route.color || '#f43f5e') : '#475569',
                  weight: isSelected ? 6.5 : 3.5,
                  opacity: isSelected ? 1.0 : 0.35
                }}
                eventHandlers={{
                  click: () => onSelectRoute && onSelectRoute(route.id)
                }}
              >
                <Popup>
                  <div className="text-xs font-sans space-y-1">
                    <div>
                      <strong className="text-rose-500">🚆 Jalur Rel: {seg.origin_station} ➔ {seg.dest_station}</strong>
                    </div>
                    <div>
                      Jarak Rel: <strong>{seg.rail_km ?? route.distance_km} km</strong> • Total: <strong>±{route.duration_minutes} menit</strong>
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

              {/* 3. Last-Mile: Stasiun Tujuan menuju Titik Akhir */}
              <Polyline
                positions={seg.last_mile}
                pathOptions={{
                  color: isSelected ? '#10b981' : '#64748b',
                  weight: isSelected ? 4.5 : 3,
                  dashArray: '6, 8',
                  opacity: isSelected ? 0.95 : 0.35
                }}
                eventHandlers={{
                  click: () => onSelectRoute && onSelectRoute(route.id)
                }}
              >
                <Popup>
                  <div className="text-xs font-sans">
                    <strong className="text-emerald-600">🚶/🛵 Akses Akhir dari Stasiun</strong><br />
                    Dari: <strong>{seg.dest_station}</strong> ke Titik Tujuan<br />
                    {seg.last_mile_km ? `Jarak Akses: ${seg.last_mile_km} km` : ''}
                  </div>
                </Popup>
              </Polyline>

              {/* 4. Titik-Titik Stasiun (Awal, Transit yang Dilewati, dan Akhir) */}
              {isSelected && stations.map((st, idx) => {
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

        return (
          <Polyline
            key={route.id}
            positions={route.coordinates}
            pathOptions={{
              color: isSelected ? route.color : '#475569',
              weight: isSelected ? 6 : 3.5,
              opacity: isSelected ? 0.95 : 0.4,
              dashArray: isSelected ? null : '5, 8'
            }}
            eventHandlers={{
              click: () => onSelectRoute && onSelectRoute(route.id)
            }}
          >
            <Popup>
              <div className="text-xs font-sans">
                <strong>{route.label}</strong><br />
                Jarak: {route.distance_km} km<br />
                Durasi: &plusmn;{route.duration_minutes} menit
              </div>
            </Popup>
          </Polyline>
        )
      })}
    </>
  )
}
