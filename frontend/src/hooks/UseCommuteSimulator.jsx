import { useCallback, useState, useEffect, useRef } from 'react'
import { geocodeSearch, reverseGeocode } from '../api/geocodingApi'
import { getRoutePreviewApi, analyzeRouteApi } from '../api/commuteApi'

const REVEAL_EXPAND_DURATION_MS = 880

function isReducedMotionActive() {
  if (typeof window === 'undefined') return false
  const prefersReduced = Boolean(
    window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches
  )
  const liteAttr =
    typeof document !== 'undefined' && document.documentElement?.dataset?.liteMode === 'true'
  return prefersReduced || liteAttr
}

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
  const analyzeSeqRef = useRef(0)
  const skipNextPreviewEffectRef = useRef(false)
  const revealTimerRef = useRef(null)
  const isMountedRef = useRef(true)

  useEffect(() => {
    isMountedRef.current = true
    return () => {
      isMountedRef.current = false
      if (revealTimerRef.current) {
        clearTimeout(revealTimerRef.current)
        revealTimerRef.current = null
      }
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
  // State animasi reveal & auto-scroll khusus aksi "Analisis Rute" baru
  const [revealPhase, setRevealPhase] = useState('idle') // 'idle' | 'loading' | 'expanding' | 'revealed'
  const [pendingScrollToken, setPendingScrollToken] = useState(0)

  const consumePendingScroll = useCallback(() => {
    setPendingScrollToken(0)
  }, [])

  // Ambil rute otomatis tiap kali asal, tujuan, atau moda berubah
  useEffect(() => {
    if (!originCoords || !destCoords) return undefined
    if (skipNextPreviewEffectRef.current) {
      skipNextPreviewEffectRef.current = false
      return undefined
    }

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
    const seq = ++analyzeSeqRef.current
    if (revealTimerRef.current) {
      clearTimeout(revealTimerRef.current)
      revealTimerRef.current = null
    }
    setLoading(true)
    setErrorMsg(null)
    setRevealPhase('loading')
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

      if (isMountedRef.current && analyzeSeqRef.current === seq && data) {
        setSummary(data.summary)
        setResults(data.options)
        if (data.routes_preview && data.routes_preview.length > 0) {
          setRoutesPreview(data.routes_preview)
        }

        if (isReducedMotionActive()) {
          setRevealPhase('idle')
          setPendingScrollToken(seq)
        } else {
          setRevealPhase('expanding')
          revealTimerRef.current = setTimeout(() => {
            if (isMountedRef.current && analyzeSeqRef.current === seq) {
              setRevealPhase('revealed')
              setPendingScrollToken(seq)
              revealTimerRef.current = null
            }
          }, REVEAL_EXPAND_DURATION_MS)
        }
      }
    } catch (err) {
      console.error('Gagal eksekusi analisis:', err)
      if (isMountedRef.current && analyzeSeqRef.current === seq) {
        setRevealPhase('idle')
        setErrorMsg(err.message || 'Gagal menghubungkan ke backend analisis.')
      }
    } finally {
      if (isMountedRef.current && analyzeSeqRef.current === seq) {
        setLoading(false)
      }
    }
  }

  /**
   * Memuat ulang parameter rute dari Nota Perjalanan ke peta & simulator,
   * langsung menampilkan snapshot tersimpan (bila ada), lalu menyegarkan rute
   * dan hasil analisis secara otomatis di latar belakang (tanpa membajak scroll).
   */
  const handleLoadTripNote = async (note) => {
    if (!note) return

    const seq = ++analyzeSeqRef.current
    if (revealTimerRef.current) {
      clearTimeout(revealTimerRef.current)
      revealTimerRef.current = null
    }
    setRevealPhase('idle')
    setPendingScrollToken(0)
    setErrorMsg(null)
    setPickingTarget(null)
    geocodeSeqRef.current.origin += 1
    geocodeSeqRef.current.destination += 1
    setResolvingPin(null)

    const validPair = (coords) =>
      Array.isArray(coords) &&
      coords.length >= 2 &&
      Number.isFinite(Number(coords[0])) &&
      Number.isFinite(Number(coords[1]))

    const nextMode = ['krl', 'motorcycle', 'car'].includes(note.modeKey)
      ? note.modeKey
      : selectedMode
    const nextDeparture = note.departureTime || departureTime
    const nextTargetArrival = note.targetArrivalTime || targetArrivalTime
    const nextDayType = note.dayType || dayType
    const nextDriverSkill = note.driverSkill || driverSkill
    const nextOriginText = note.originText || originText
    const nextDestText = note.destText || destText
    const desiredRouteId = Number.isFinite(Number(note.selectedRouteId))
      ? Number(note.selectedRouteId)
      : 0

    let nextOriginCoords = validPair(note.originCoords)
      ? [Number(note.originCoords[0]), Number(note.originCoords[1])]
      : null
    let nextDestCoords = validPair(note.destCoords)
      ? [Number(note.destCoords[0]), Number(note.destCoords[1])]
      : null

    setOriginText(nextOriginText)
    setDestText(nextDestText)
    setDepartureTime(nextDeparture)
    setTargetArrivalTime(nextTargetArrival)
    setDayType(nextDayType)
    setDriverSkill(nextDriverSkill)

    // Tampilkan snapshot hasil terakhir seketika agar respons terasa instan
    const hasSnapshot =
      Boolean(note.snapshot?.summary) &&
      Array.isArray(note.snapshot?.results) &&
      note.snapshot.results.length > 0

    if (hasSnapshot) {
      setSummary(note.snapshot.summary)
      setResults(
        note.snapshot.results.map((opt) => ({
          ...opt,
          is_selected: opt.key === nextMode,
        }))
      )
    }

    // Fallback geocoding apabila nota tidak menyimpan koordinat
    if (!nextOriginCoords && nextOriginText) {
      const geoOrigin = await geocodeSearch(nextOriginText)
      if (!isMountedRef.current || analyzeSeqRef.current !== seq) return
      if (geoOrigin) nextOriginCoords = [geoOrigin.lat, geoOrigin.lng]
    }
    if (!nextDestCoords && nextDestText) {
      const geoDest = await geocodeSearch(nextDestText)
      if (!isMountedRef.current || analyzeSeqRef.current !== seq) return
      if (geoDest) nextDestCoords = [geoDest.lat, geoDest.lng]
    }

    if (!nextOriginCoords || !nextDestCoords) {
      setSelectedMode(nextMode)
      if (!hasSnapshot && isMountedRef.current && analyzeSeqRef.current === seq) {
        setErrorMsg('Koordinat rute pada nota tidak tersedia untuk ditampilkan di peta.')
      }
      return
    }

    skipNextPreviewEffectRef.current = true
    setSelectedMode(nextMode)
    setOriginCoords(nextOriginCoords)
    setDestCoords(nextDestCoords)
    setActiveFocus(nextOriginCoords)

    setLoading(true)
    try {
      let activeRoute = null
      try {
        const previewData = await getRoutePreviewApi(nextOriginCoords, nextDestCoords, nextMode)
        if (!isMountedRef.current || analyzeSeqRef.current !== seq) return
        if (previewData?.routes && previewData.routes.length > 0) {
          setRoutesPreview(previewData.routes)
          const matchedRoute =
            previewData.routes.find((r) => r.id === desiredRouteId) || previewData.routes[0]
          setSelectedRouteId(matchedRoute.id ?? 0)
          activeRoute = matchedRoute
        }
      } catch (previewErr) {
        console.error('Gagal memuat pratinjau rute nota:', previewErr)
      }

      const data = await analyzeRouteApi({
        originCoords: nextOriginCoords,
        destCoords: nextDestCoords,
        selectedMode: nextMode,
        driverSkill: nextDriverSkill,
        departureTime: nextDeparture,
        dayType: nextDayType,
        targetArrivalTime: nextTargetArrival,
        selectedRoute: activeRoute,
      })

      if (isMountedRef.current && analyzeSeqRef.current === seq && data) {
        setSummary(data.summary)
        setResults(data.options)
        if (data.routes_preview && data.routes_preview.length > 0) {
          setRoutesPreview(data.routes_preview)
        }
      }
    } catch (err) {
      console.error('Gagal menyegarkan analisis dari nota:', err)
      if (!hasSnapshot && isMountedRef.current && analyzeSeqRef.current === seq) {
        setErrorMsg(err.message || 'Gagal menghubungkan ke backend analisis.')
      }
    } finally {
      if (isMountedRef.current && analyzeSeqRef.current === seq) {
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
    revealPhase,
    pendingScrollToken,
    consumePendingScroll,
    handleSearchOrigin,
    handleSearchDest,
    handlePickOrigin,
    handlePickLocation,
    handleSwapLocations,
    handleApplyPreset,
    handleAnalyze,
    handleLoadTripNote,
  }
}
