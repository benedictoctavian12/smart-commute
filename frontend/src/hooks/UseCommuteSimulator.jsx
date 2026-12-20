import { useCallback, useState, useEffect, useRef } from 'react'
import { geocodeSearch, reverseGeocode } from '../api/geocodingApi'
import { getRoutePreviewApi, analyzeRouteApi } from '../api/commuteApi'
import {
  getDayTypeForDate,
  getTodayDateISO,
  normalizeDateISO,
} from '../utils/dateUtils'
import { pickRandomPublicLocationPair } from '../utils/publicLocations'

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
  // Pasangan lokasi publik acak (origin !== destination) saat pertama kali dibuka
  const [initialPair] = useState(() => pickRandomPublicLocationPair())

  // Koordinat & input teks
  const [originCoords, setOriginCoords] = useState(() => initialPair.originCoords)
  const [destCoords, setDestCoords] = useState(() => initialPair.destCoords)
  const [originText, setOriginText] = useState(() => initialPair.originText)
  const [destText, setDestText] = useState(() => initialPair.destText)
  const [activeFocus, setActiveFocus] = useState(null)

  // Mode pinpoint peta eksplisit
  const [pickingTarget, setPickingTarget] = useState(null)
  const [resolvingPin, setResolvingPin] = useState(null)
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

  // Parameter perjalanan & kendaraan (dengan tanggal perjalanan plannedDate)
  const [selectedMode, setSelectedMode] = useState('motorcycle')
  const [driverSkill, setDriverSkill] = useState('pro')
  const [plannedDate, setPlannedDateState] = useState(() => getTodayDateISO())
  const [departureTime, setDepartureTime] = useState('07:30')
  const [dayType, setDayType] = useState(() => getDayTypeForDate(getTodayDateISO()))

  // Sinkronkan otomatis Hari Kerja / Akhir Pekan saat tanggal berubah (tetap bisa diubah manual)
  const handleSetPlannedDate = useCallback((nextRawDate) => {
    const normalized = normalizeDateISO(nextRawDate) || getTodayDateISO()
    setPlannedDateState(normalized)
    setDayType(getDayTypeForDate(normalized))
  }, [])

  // Hasil evaluasi analitik & status
  const [summary, setSummary] = useState(null)
  const [results, setResults] = useState(null)
  const [loading, setLoading] = useState(false)
  const [errorMsg, setErrorMsg] = useState(null)
  const [revealPhase, setRevealPhase] = useState('idle')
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
        plannedDate,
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
   * Memuat ulang parameter rute dari Nota Perjalanan (termasuk plannedDate) ke peta & simulator.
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
    const nextPlannedDate = normalizeDateISO(note.plannedDate) || plannedDate || getTodayDateISO()
    const nextDeparture = note.departureTime || departureTime
    const nextDayType = note.dayType || getDayTypeForDate(nextPlannedDate) || dayType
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
    setPlannedDateState(nextPlannedDate)
    setDepartureTime(nextDeparture)
    setDayType(nextDayType)
    setDriverSkill(nextDriverSkill)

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
        plannedDate: nextPlannedDate,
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
    plannedDate,
    setPlannedDate: handleSetPlannedDate,
    departureTime,
    setDepartureTime,
    dayType,
    setDayType,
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
