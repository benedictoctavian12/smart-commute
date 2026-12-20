export const PUBLIC_LOCATIONS = [
  {
    id: 'bsd-city',
    name: 'BSD City (The Breeze / AEON)',
    coords: [-6.3022, 106.6524],
  },
  {
    id: 'soetta-t3',
    name: 'Bandara Soekarno-Hatta (Terminal 3)',
    coords: [-6.1256, 106.6559],
  },
  {
    id: 'monas-gambir',
    name: 'Monas / Gambir, Jakarta Pusat',
    coords: [-6.1767, 106.8306],
  },
  {
    id: 'bundaran-hi',
    name: 'Bundaran HI / Sudirman',
    coords: [-6.195, 106.823],
  },
  {
    id: 'scbd',
    name: 'SCBD, Jakarta Selatan',
    coords: [-6.2248, 106.8097],
  },
  {
    id: 'kota-tua',
    name: 'Kota Tua, Jakarta Barat',
    coords: [-6.1352, 106.8133],
  },
  {
    id: 'stasiun-bekasi',
    name: 'Stasiun Bekasi',
    coords: [-6.2361, 107.0005],
  },
  {
    id: 'depok-ui',
    name: 'Depok (UI / Margonda)',
    coords: [-6.3646, 106.8316],
  },
  {
    id: 'stasiun-bandung',
    name: 'Stasiun Bandung',
    coords: [-6.9126, 107.6024],
  },
]

const LOCATION_BY_ID = Object.fromEntries(PUBLIC_LOCATIONS.map((loc) => [loc.id, loc]))

export const PUBLIC_ROUTE_PRESETS = [
  {
    id: 'bsd-scbd',
    label: 'BSD → SCBD',
    originText: LOCATION_BY_ID['bsd-city'].name,
    originCoords: [...LOCATION_BY_ID['bsd-city'].coords],
    destText: LOCATION_BY_ID['scbd'].name,
    destCoords: [...LOCATION_BY_ID['scbd'].coords],
  },
  {
    id: 'soetta-hi',
    label: 'Bandara Soetta → Bundaran HI',
    originText: LOCATION_BY_ID['soetta-t3'].name,
    originCoords: [...LOCATION_BY_ID['soetta-t3'].coords],
    destText: LOCATION_BY_ID['bundaran-hi'].name,
    destCoords: [...LOCATION_BY_ID['bundaran-hi'].coords],
  },
  {
    id: 'bekasi-sudirman',
    label: 'Bekasi → Sudirman',
    originText: LOCATION_BY_ID['stasiun-bekasi'].name,
    originCoords: [...LOCATION_BY_ID['stasiun-bekasi'].coords],
    destText: LOCATION_BY_ID['bundaran-hi'].name,
    destCoords: [...LOCATION_BY_ID['bundaran-hi'].coords],
  },
]

/**
 * Pilih pasangan lokasi publik acak (origin !== destination) di Pulau Jawa / Jabodetabek.
 */
export function pickRandomPublicLocationPair() {
  const count = PUBLIC_LOCATIONS.length
  const originIdx = Math.floor(Math.random() * count)
  let destIdx = Math.floor(Math.random() * (count - 1))
  if (destIdx >= originIdx) {
    destIdx += 1
  }

  const origin = PUBLIC_LOCATIONS[originIdx]
  const dest = PUBLIC_LOCATIONS[destIdx]

  return {
    originText: origin.name,
    originCoords: [...origin.coords],
    destText: dest.name,
    destCoords: [...dest.coords],
  }
}
