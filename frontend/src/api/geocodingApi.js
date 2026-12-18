function isValidLatLng(lat, lng) {
  return (
    Number.isFinite(lat) &&
    Number.isFinite(lng) &&
    lat >= -90 &&
    lat <= 90 &&
    lng >= -180 &&
    lng <= 180
  )
}

async function fetchWithTimeout(url, options = {}, timeoutMs = 4500) {
  const controller = new AbortController()
  const timer = setTimeout(() => controller.abort(), timeoutMs)
  try {
    return await fetch(url, { ...options, signal: controller.signal })
  } finally {
    clearTimeout(timer)
  }
}

/**
 * Mencari latitude dan longitude dari teks alamat secara global via Nominatim & Photon OSM
 */
export async function geocodeSearch(queryText) {
  if (!queryText || !queryText.trim()) return null

  const trimmed = queryText.trim()

  // 1. Jika input langsung berupa koordinat "lat, lng"
  const coordMatch = trimmed.match(/^\s*([-+]?\d*\.?\d+)\s*,\s*([-+]?\d*\.?\d+)\s*$/)
  if (coordMatch) {
    const lat = parseFloat(coordMatch[1])
    const lng = parseFloat(coordMatch[2])
    if (isValidLatLng(lat, lng)) {
      return {
        lat,
        lng,
        displayName: `Titik Koordinat (${lat.toFixed(4)}, ${lng.toFixed(4)})`
      }
    }
  }

  // 2. Pencarian Global Utama: OpenStreetMap Nominatim
  try {
    const url = `https://nominatim.openstreetmap.org/search?format=json&q=${encodeURIComponent(
      trimmed
    )}&limit=1`

    const res = await fetchWithTimeout(url, {
      headers: {
        'Accept-Language': 'id,en',
      },
    })

    if (res.ok) {
      const data = await res.json()
      if (Array.isArray(data) && data.length > 0) {
        const lat = parseFloat(data[0].lat)
        const lng = parseFloat(data[0].lon)
        if (isValidLatLng(lat, lng)) {
          return {
            lat,
            lng,
            displayName: data[0].display_name || trimmed
          }
        }
      }
    }
  } catch {
    // Fallback to Photon
  }

  // 3. Fallback Pencarian Global: Photon Komoot OSM
  try {
    const photonUrl = `https://photon.komoot.io/api/?q=${encodeURIComponent(trimmed)}&limit=1`
    const res = await fetchWithTimeout(photonUrl)
    if (res.ok) {
      const data = await res.json()
      const feats = data?.features || []
      if (feats.length > 0) {
        const coords = feats[0].geometry?.coordinates || []
        const props = feats[0].properties || {}
        if (coords.length >= 2) {
          const lat = parseFloat(coords[1])
          const lng = parseFloat(coords[0])
          if (isValidLatLng(lat, lng)) {
            const labelParts = [props.name, props.city, props.country].filter(Boolean)
            return {
              lat,
              lng,
              displayName: labelParts.join(', ') || trimmed
            }
          }
        }
      }
    }
  } catch {
    // Return null cleanly
  }

  return null
}

/**
 * Mengubah koordinat (lat, lng) menjadi nama alamat terdekat via Nominatim & Photon Reverse.
 * Mengembalikan string alamat singkat atau null jika timeout/tidak ditemukan.
 */
export async function reverseGeocode(lat, lng) {
  if (!isValidLatLng(lat, lng)) return null

  // 1. Nominatim Reverse Geocoding
  try {
    const url = `https://nominatim.openstreetmap.org/reverse?format=jsonv2&lat=${encodeURIComponent(
      lat
    )}&lon=${encodeURIComponent(lng)}&zoom=18&addressdetails=1`
    const res = await fetchWithTimeout(url, {
      headers: {
        'Accept-Language': 'id,en',
      },
    }, 3500)
    if (res.ok) {
      const data = await res.json()
      const addr = data?.address || {}
      const parts = [
        addr.road || addr.pedestrian || addr.residential || addr.amenity || addr.building,
        addr.neighbourhood || addr.suburb || addr.village,
        addr.city_district || addr.city || addr.town,
      ].filter(Boolean)
      if (parts.length > 0) {
        return parts.slice(0, 3).join(', ')
      }
      if (data?.display_name) {
        return data.display_name.split(',').slice(0, 3).map((s) => s.trim()).join(', ')
      }
    }
  } catch {
    // Fallback to Photon
  }

  // 2. Fallback: Photon Reverse Geocoding
  try {
    const photonUrl = `https://photon.komoot.io/reverse?lat=${encodeURIComponent(
      lat
    )}&lon=${encodeURIComponent(lng)}`
    const res = await fetchWithTimeout(photonUrl, {}, 3500)
    if (res.ok) {
      const data = await res.json()
      const props = data?.features?.[0]?.properties
      if (props) {
        const parts = [
          props.name || props.street,
          props.district || props.suburb,
          props.city || props.county,
        ].filter(Boolean)
        if (parts.length > 0) {
          return parts.slice(0, 3).join(', ')
        }
      }
    }
  } catch {
    // Ignore and allow coordinate fallback
  }

  return null
}