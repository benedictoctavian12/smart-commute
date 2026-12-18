import React from 'react'
import L from 'leaflet'
import { Marker, Popup, Polyline, CircleMarker, Tooltip } from 'react-leaflet'

function createPinIcon(label, bgColor, borderColor) {
  return L.divIcon({
    className: 'custom-pin-marker',
    html: `<div style="display:flex;flex-direction:column;align-items:center;transform:translate(-50%,-100%);">
      <div style="width:26px;height:26px;border-radius:9999px;background:${bgColor};border:2px solid ${borderColor};color:#0e1013;font-weight:700;font-size:11px;display:flex;align-items:center;justify-content:center;box-shadow:0 4px 12px rgba(0,0,0,0.55);">${label}</div>
      <div style="width:2px;height:7px;background:${borderColor};"></div>
    </div>`,
    iconSize: [0, 0],
    iconAnchor: [0, 0],
    popupAnchor: [0, -32],
  })
}

const ORIGIN_PIN_ICON = createPinIcon('A', '#10b981', '#d1fae5')
const DEST_PIN_ICON = createPinIcon('B', '#f59e0b', '#fef3c7')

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
          <Tooltip
            direction="top"
            offset={[0, -34]}
            permanent
            className="!bg-[#13161b]/95 !text-emerald-300 !border-white/15 !text-[10px] !font-medium !px-2 !py-0.5 !rounded-md !shadow-md"
          >
            Asal
          </Tooltip>
          <Popup>
            <div className="text-xs font-sans space-y-1">
              <span className="font-semibold text-emerald-400">Titik Asal (A)</span>
              <div className="text-zinc-200">{originText}</div>
              <div className="text-[10px] text-zinc-400">Geser pin di peta untuk penyesuaian titik</div>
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
          <Tooltip
            direction="top"
            offset={[0, -34]}
            permanent
            className="!bg-[#13161b]/95 !text-amber-300 !border-white/15 !text-[10px] !font-medium !px-2 !py-0.5 !rounded-md !shadow-md"
          >
            Tujuan
          </Tooltip>
          <Popup>
            <div className="text-xs font-sans space-y-1">
              <span className="font-semibold text-amber-400">Titik Tujuan (B)</span>
              <div className="text-zinc-200">{destText}</div>
              <div className="text-[10px] text-zinc-400">Geser pin di peta untuk penyesuaian titik</div>
            </div>
          </Popup>
        </Marker>
      )}

      {sortedRoutes.map((route) => {
        const isSelected = route.id === selectedRouteId

        if (route.mode_type === 'krl' && route.segments) {
          const seg = route.segments
          const stations =
            seg.stations_passed && seg.stations_passed.length > 0
              ? seg.stations_passed
              : [
                  ...(seg.origin_station_coords
                    ? [
                        {
                          name: seg.origin_station,
                          lat: seg.origin_station_coords[0],
                          lng: seg.origin_station_coords[1],
                          role: 'origin',
                        },
                      ]
                    : []),
                  ...(seg.dest_station_coords
                    ? [
                        {
                          name: seg.dest_station,
                          lat: seg.dest_station_coords[0],
                          lng: seg.dest_station_coords[1],
                          role: 'destination',
                        },
                      ]
                    : []),
                ]

          return (
            <React.Fragment key={route.id}>
              {/* 1. First-Mile */}
              {Array.isArray(seg.first_mile) && seg.first_mile.length > 0 && (
                <Polyline
                  positions={seg.first_mile}
                  pathOptions={{
                    color: isSelected ? '#10b981' : '#52525b',
                    weight: isSelected ? 4 : 2.5,
                    dashArray: '5, 7',
                    opacity: isSelected ? 0.9 : 0.35,
                  }}
                  eventHandlers={{
                    click: () => handleRouteClick(route.id),
                  }}
                >
                  <Popup>
                    <div className="text-xs font-sans">
                      <strong className="text-emerald-400">Akses Awal ke Stasiun</strong>
                      <br />
                      Tujuan: <strong>{seg.origin_station || '-'}</strong>
                      <br />
                      {seg.first_mile_km ? `Jarak Akses: ${seg.first_mile_km} km` : ''}
                    </div>
                  </Popup>
                </Polyline>
              )}

              {/* 2. Jalur Rel */}
              {Array.isArray(seg.rail) && seg.rail.length > 0 && (
                <Polyline
                  positions={seg.rail}
                  pathOptions={{
                    color: isSelected ? '#f59e0b' : '#52525b',
                    weight: isSelected ? 5.5 : 3,
                    opacity: isSelected ? 0.95 : 0.35,
                  }}
                  eventHandlers={{
                    click: () => handleRouteClick(route.id),
                  }}
                >
                  <Popup>
                    <div className="text-xs font-sans space-y-1">
                      <div>
                        <strong className="text-amber-400">
                          Jalur Rel: {seg.origin_station || '-'} &rarr; {seg.dest_station || '-'}
                        </strong>
                      </div>
                      <div>
                        Jarak Rel: <strong>{seg.rail_km ?? route.distance_km ?? 0} km</strong> &bull; Total:{' '}
                        <strong>&plusmn;{route.duration_minutes ?? 0} menit</strong>
                      </div>
                      {stations.length > 2 && (
                        <div className="text-[11px] text-zinc-400 pt-1 border-t border-white/10 max-w-[240px]">
                          <strong className="text-zinc-200">Melewati {stations.length} Stasiun:</strong>
                          <br />
                          {stations.map((s) => s.name).join(' → ')}
                        </div>
                      )}
                    </div>
                  </Popup>
                </Polyline>
              )}

              {/* 3. Last-Mile */}
              {Array.isArray(seg.last_mile) && seg.last_mile.length > 0 && (
                <Polyline
                  positions={seg.last_mile}
                  pathOptions={{
                    color: isSelected ? '#10b981' : '#52525b',
                    weight: isSelected ? 4 : 2.5,
                    dashArray: '5, 7',
                    opacity: isSelected ? 0.9 : 0.35,
                  }}
                  eventHandlers={{
                    click: () => handleRouteClick(route.id),
                  }}
                >
                  <Popup>
                    <div className="text-xs font-sans">
                      <strong className="text-emerald-400">Akses Akhir dari Stasiun</strong>
                      <br />
                      Dari: <strong>{seg.dest_station || '-'}</strong> ke Titik Tujuan
                      <br />
                      {seg.last_mile_km ? `Jarak Akses: ${seg.last_mile_km} km` : ''}
                    </div>
                  </Popup>
                </Polyline>
              )}

              {/* 4. Titik Stasiun */}
              {isSelected &&
                stations
                  .filter((st) => Number.isFinite(Number(st?.lat)) && Number.isFinite(Number(st?.lng)))
                  .map((st, idx) => {
                    const isOriginSt = st.role === 'origin' || idx === 0
                    const isDestSt = st.role === 'destination' || idx === stations.length - 1
                    const isEndpoint = isOriginSt || isDestSt

                    return (
                      <CircleMarker
                        key={`${route.id}-st-${idx}-${st.name}`}
                        center={[st.lat, st.lng]}
                        radius={isEndpoint ? 6.5 : 4}
                        pathOptions={{
                          fillColor: isOriginSt ? '#10b981' : isDestSt ? '#f59e0b' : '#13161b',
                          color: isEndpoint ? '#f4f4f5' : '#f59e0b',
                          weight: isEndpoint ? 2 : 1.75,
                          fillOpacity: 1.0,
                        }}
                      >
                        <Popup>
                          <div className="text-xs font-sans">
                            <span className="font-semibold text-amber-400">
                              {isOriginSt
                                ? 'Stasiun Keberangkatan'
                                : isDestSt
                                  ? 'Stasiun Kedatangan'
                                  : `Stasiun Transit (#${idx})`}
                            </span>
                            <br />
                            <strong className="text-zinc-100">{st.name}</strong>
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
              color: isSelected ? '#10b981' : '#52525b',
              weight: isSelected ? 5 : 3,
              opacity: isSelected ? 0.92 : 0.4,
              dashArray: isSelected ? null : '5, 8',
            }}
            eventHandlers={{
              click: () => handleRouteClick(route.id),
            }}
          >
            <Popup>
              <div className="text-xs font-sans">
                <strong className="text-zinc-100">{route.label || 'Rute'}</strong>
                <br />
                Jarak: {route.distance_km ?? 0} km
                <br />
                Durasi: &plusmn;{route.duration_minutes ?? 0} menit
              </div>
            </Popup>
          </Polyline>
        )
      })}
    </>
  )
}
