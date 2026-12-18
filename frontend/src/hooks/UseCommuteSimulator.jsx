import { useState, useEffect, useRef } from 'react'
import { geocodeSearch, reverseGeocode } from '../api/geocodingApi'
import { getRoutePreviewApi, analyzeRouteApi } from '../api/commuteApi'

export function useCommuteSimulator() {
  // Koordinat & input teks
  const [originCoords, setOriginCoords] = useState([-6.1301, 106.6930])
  const [destCoords, setDestCoords] = useState([-6.2018, 106.7822])
  const [originText, setOriginText] = useState('Citra 2 Extension, Jakarta Barat')
  const [destText, setDestText] = useState('BINUS Anggrek')
  const [activeFocus, setActiveFocus] = useState(null)

  // Mode pinpoint peta eksplisit (default null agar klik biasa tidak mengubah pin)
  const [pickingTarget, setPickingTarget] = useState(null) // null | 'origin' | 'destination'
  const [resolvingPin, setResolvingPin] = useState(null) // null | 'origin' | 'destination'
  const geocodeSeqRef = useRef({ origin: 0, destination: 0 })
  const isMountedRef = useRef(true)

  useEffect(() => {
    isMountedRef.current = true
    return () => {
      isMountedRef.current = false
    }
  }, [])

  // Opsi rute dinamis (OSRM / Rail)
  const [routesPreview, setRoutesPreview] = useState([])
  const [selectedRouteId, setSelectedRouteId] = useState(0)

  // Parameter perjalanan & kendaraan
  const [selectedMode, setSelectedMode] = useState('motorcycle')
  const [driverSkill, setDriverSkill] = useState('pro')
  const [departureTime, setDepartureTime] = useState('07:30')
  const [dayType, setDayType] = useState('weekday')
  const [targetArrivalTime, setTargetArrivalTime] = useState('09:00')

  // Hasil evaluasi analitik & status
  const [summary, setSummary] = useState(null)
  const [results, setResults] = useState(null)
  const [loading, setLoading] = useState(false)
  const [errorMsg, setErrorMsg] = useState(null)

  // Ambil rute otomatis tiap kali asal, tujuan, atau moda berubah
  useEffect(() => {
    if (!originCoords || !destCoords) return undefined

    let isMounted = true
    getRoutePreviewApi(originCoords, destCoords, selectedMode)
      .then((data) => {
        if (isMounted && data.routes && data.routes.length > 0) {
          setRoutesPreview(data.routes)
          setSelectedRouteId(0)
        }
      })
      .catch((err) => {
        if (isMounted) {
          console.error('Gagal memuat rute:', err)
        }
      })

    return () => {
      isMounted = false
    }
  }, [originCoords, destCoords, selectedMode])

  const handleSearchOrigin = async () => {
    setErrorMsg(null)
    if (!originText || !originText.trim()) {
      setErrorMsg('Silakan masukkan alamat asal terlebih dahulu.')
      return
    }
    const res = await geocodeSearch(originText)
    if (!isMountedRef.current) return
    if (res) {
      setOriginCoords([res.lat, res.lng])
      setActiveFocus([res.lat, res.lng])
    } else {
      setErrorMsg(`Alamat asal '${originText}' tidak ditemukan.`)
    }
  }

  const handleSearchDest = async () => {
    setErrorMsg(null)
    if (!destText || !destText.trim()) {
      setErrorMsg('Silakan masukkan alamat tujuan terlebih dahulu.')
      return
    }
    const res = await geocodeSearch(destText)
    if (!isMountedRef.current) return
    if (res) {
      setDestCoords([res.lat, res.lng])
      setActiveFocus([res.lat, res.lng])
    } else {
      setErrorMsg(`Tujuan '${destText}' tidak ditemukan.`)
    }
  }

  /**
   * Menetapkan titik koordinat Asal atau Tujuan dari klik/drag pin peta,
   * langsung keluar dari mode pilih pin (auto-exit), mengisi fallback koordinat,
   * lalu memperbarui label alamat via reverse geocoding.
   */
  const handlePickLocation = async (target, coords) => {
    if (target !== 'origin' && target !== 'destination') return
    if (!Array.isArray(coords) || coords.length < 2) return

    const lat = Number(coords[0])
    const lng = Number(coords[1])
    if (!Number.isFinite(lat) || !Number.isFinite(lng)) return

    const nextCoords = [lat, lng]
    const fallbackLabel = `${lat.toFixed(5)}, ${lng.toFixed(5)}`

    setErrorMsg(null)
    setPickingTarget(null)
    setActiveFocus(nextCoords)

    if (target === 'origin') {
      setOriginCoords(nextCoords)
      setOriginText(fallbackLabel)
    } else {
      setDestCoords(nextCoords)
      setDestText(fallbackLabel)
    }

    geocodeSeqRef.current[target] += 1
    const seq = geocodeSeqRef.current[target]
    setResolvingPin(target)

    try {
      const address = await reverseGeocode(lat, lng)
      if (isMountedRef.current && address && geocodeSeqRef.current[target] === seq) {
        if (target === 'origin') {
          setOriginText(address)
        } else {
          setDestText(address)
        }
      }
    } finally {
      if (isMountedRef.current && geocodeSeqRef.current[target] === seq) {
        setResolvingPin((prev) => (prev === target ? null : prev))
      }
    }
  }

  const handlePickOrigin = (coords) => {
    handlePickLocation('origin', coords)
  }

  const handleSwapLocations = () => {
    setErrorMsg(null)
    setPickingTarget(null)
    geocodeSeqRef.current.origin += 1
    geocodeSeqRef.current.destination += 1
    setResolvingPin(null)

    setOriginCoords(destCoords)
    setDestCoords(originCoords)
    setOriginText(destText)
    setDestText(originText)
    setActiveFocus(destCoords)
  }

  const handleApplyPreset = (preset) => {
    if (!preset?.originCoords || !preset?.destCoords) return
    setErrorMsg(null)
    setPickingTarget(null)
    geocodeSeqRef.current.origin += 1
    geocodeSeqRef.current.destination += 1
    setResolvingPin(null)

    setOriginCoords(preset.originCoords)
    setDestCoords(preset.destCoords)
    setOriginText(preset.originText)
    setDestText(preset.destText)
    setActiveFocus(preset.originCoords)
  }

  const handleAnalyze = async () => {
    setLoading(true)
    setErrorMsg(null)
    try {
      const activeRoute =
        routesPreview.find((r) => r.id === selectedRouteId) ||
        routesPreview[0] ||
        null

      const data = await analyzeRouteApi({
        originCoords,
        destCoords,
        selectedMode,
        driverSkill,
        departureTime,
        dayType,
        targetArrivalTime,
        selectedRoute: activeRoute,
      })

      if (isMountedRef.current && data) {
        setSummary(data.summary)
        setResults(data.options)
        if (data.routes_preview && data.routes_preview.length > 0) {
          setRoutesPreview(data.routes_preview)
        }
      }
    } catch (err) {
      console.error('Gagal eksekusi analisis:', err)
      if (isMountedRef.current) {
        setErrorMsg(err.message || 'Gagal menghubungkan ke backend analisis.')
      }
    } finally {
      if (isMountedRef.current) {
        setLoading(false)
      }
    }
  }

  return {
    originCoords,
    destCoords,
    originText,
    setOriginText,
    destText,
    setDestText,
    activeFocus,
    pickingTarget,
    setPickingTarget,
    resolvingPin,
    routesPreview,
    selectedRouteId,
    setSelectedRouteId,
    selectedMode,
    setSelectedMode,
    driverSkill,
    setDriverSkill,
    departureTime,
    setDepartureTime,
    dayType,
    setDayType,
    targetArrivalTime,
    setTargetArrivalTime,
    summary,
    results,
    loading,
    errorMsg,
    handleSearchOrigin,
    handleSearchDest,
    handlePickOrigin,
    handlePickLocation,
    handleSwapLocations,
    handleApplyPreset,
    handleAnalyze,
  }
}
