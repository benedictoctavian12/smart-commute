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
    if (!isNaN(lat) && !isNaN(lng)) {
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

    const res = await fetch(url, {
      headers: {
        "Accept-Language": "id,en",
        "User-Agent": "SmartCommuteDSS/2.0"
      }
    })

    if (res.ok) {
      const data = await res.json()
      if (data && data.length > 0) {
        return {
          lat: parseFloat(data[0].lat),
          lng: parseFloat(data[0].lon),
          displayName: data[0].display_name
        }
      }
    }
  } catch (err) {
    console.warn("Nominatim geocoding fallback to Photon:", err)
  }

  // 3. Fallback Pencarian Global: Photon Komoot OSM
  try {
    const photonUrl = `https://photon.komoot.io/api/?q=${encodeURIComponent(trimmed)}&limit=1`
    const res = await fetch(photonUrl)
    if (res.ok) {
      const data = await res.json()
      const feats = data?.features || []
      if (feats.length > 0) {
        const coords = feats[0].geometry?.coordinates || []
        const props = feats[0].properties || {}
        if (coords.length >= 2) {
          const labelParts = [props.name, props.city, props.country].filter(Boolean)
          return {
            lat: parseFloat(coords[1]),
            lng: parseFloat(coords[0]),
            displayName: labelParts.join(", ") || trimmed
          }
        }
      }
    }
  } catch (err) {
    console.error("Photon geocoding fetch error:", err)
  }

  return null
}