import { useCallback, useEffect, useState } from 'react'
import { parsePm25, safeNum } from '../components/three/tradeOffUtils'
import {
  formatShortDateID,
  getDayTypeForDate,
  getTodayDateISO,
  normalizeDateISO,
} from '../utils/dateUtils'

export const TRIP_NOTES_STORAGE_KEY = 'smart_commute_trip_notes_v1'
const MAX_TRIP_NOTES = 50

export const MODE_LABELS = {
  krl: { short: 'KRL', full: 'KRL / Transit Rel' },
  motorcycle: { short: 'Motor', full: 'Sepeda Motor' },
  car: { short: 'Mobil', full: 'Mobil Pribadi' },
}

function isValidCoords(coords) {
  return (
    Array.isArray(coords) &&
    coords.length >= 2 &&
    Number.isFinite(Number(coords[0])) &&
    Number.isFinite(Number(coords[1]))
  )
}

export function normalizeTimeHHMM(rawTime, fallback = '07:30') {
  if (!rawTime) return fallback
  const match = String(rawTime).match(/(\d{1,2}):(\d{2})/)
  if (!match) return fallback
  const h = Math.min(23, Math.max(0, Number(match[1])))
  const m = Math.min(59, Math.max(0, Number(match[2])))
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`
}

export function computeEstimatedArrival(departureTime, durationMin) {
  const normalized = normalizeTimeHHMM(departureTime, '07:30')
  const [hStr, mStr] = normalized.split(':')
  const startMinutes = Number(hStr) * 60 + Number(mStr)
  const addMinutes = Math.max(0, Math.round(safeNum(durationMin, 0)))
  const total = startMinutes + addMinutes
  const wrapped = ((total % 1440) + 1440) % 1440
  const arrH = Math.floor(wrapped / 60)
  const arrM = wrapped % 60
  const hhmm = `${String(arrH).padStart(2, '0')}:${String(arrM).padStart(2, '0')}`
  return total >= 1440 ? `${hhmm} (+1h)` : hhmm
}

export function formatTripDuration(totalMinutes) {
  const rounded = Math.max(0, Math.round(safeNum(totalMinutes, 0)))
  if (rounded < 60) return `${rounded} mnt`
  const h = Math.floor(rounded / 60)
  const m = rounded % 60
  return m > 0 ? `${h}j ${m}m` : `${h} jam`
}

export function getLateRiskMeta(pLate) {
  const p = Math.min(1, Math.max(0, safeNum(pLate, 0)))
  const pct = Math.round(p * 100)
  if (p < 0.25) {
    return {
      pct,
      level: 'Rendah',
      tone: 'emerald',
      summary: `${pct}% (Rendah)`,
    }
  }
  if (p < 0.55) {
    return {
      pct,
      level: 'Sedang',
      tone: 'amber',
      summary: `${pct}% (Sedang)`,
    }
  }
  return {
    pct,
    level: 'Tinggi',
    tone: 'amber',
    summary: `${pct}% (Tinggi)`,
  }
}

export function resolveNotePlannedDate(note) {
  if (!note) return null
  return normalizeDateISO(note.plannedDate) || normalizeDateISO(note.createdAt) || null
}

export function buildTripNotePayload({
  option,
  summary,
  results,
  originText,
  destText,
  originCoords,
  destCoords,
  plannedDate,
  departureTime,
  dayType = 'weekday',
  driverSkill = 'pro',
  selectedRouteId = 0,
  userNote = '',
}) {
  const modeKey = option?.key || 'motorcycle'
  const modeMeta = MODE_LABELS[modeKey] || { short: modeKey.toUpperCase(), full: option?.mode || modeKey }
  const resolvedPlannedDate =
    normalizeDateISO(plannedDate) ||
    normalizeDateISO(summary?.planned_date) ||
    getTodayDateISO()
  const depTime = normalizeTimeHHMM(departureTime || summary?.planned_departure, '07:30')
  const durationMin = Math.max(0, Math.round(safeNum(option?.duration_min, summary?.base_duration_min || 0)))
  const estimatedArrival = computeEstimatedArrival(depTime, durationMin)
  const pLate = safeNum(option?.p_late, 0)
  const lateMeta = getLateRiskMeta(pLate)

  const weatherCondition = summary?.weather_live?.condition || 'Cuaca standar'
  const weatherTemp =
    summary?.weather_live?.temp !== undefined &&
    summary?.weather_live?.temp !== null &&
    Number.isFinite(Number(summary.weather_live.temp))
      ? Math.round(Number(summary.weather_live.temp))
      : null

  const pm25FromOpt = parsePm25(option?.aqi_risk)
  const pm25FromTelemetry = safeNum(summary?.ml_telemetry?.ambient_pm25_ugm3, 0)
  const pm25Value = pm25FromOpt > 0 ? pm25FromOpt : pm25FromTelemetry > 0 ? pm25FromTelemetry : null

  const isLongRange = Boolean(
    summary?.weather_live?.forecast_mode === 'long_range' || summary?.weather_live?.is_estimated
  )
  const weatherPart = isLongRange
    ? 'Estimasi >16 hari'
    : weatherTemp !== null
      ? `${weatherCondition} ${weatherTemp}°C`
      : weatherCondition
  const pm25Part = pm25Value !== null ? `PM2.5 ${pm25Value.toFixed(1)} µg/m³` : option?.aqi_risk || ''
  const weatherPm25Summary = pm25Part ? `${weatherPart} • ${pm25Part}` : weatherPart

  const resolvedOrigin = (originText || '').trim() || summary?.origin_resolved || 'Titik Asal'
  const resolvedDest = (destText || '').trim() || summary?.destination_resolved || 'Titik Tujuan'
  const distanceKm =
    summary?.distance_km !== undefined &&
    summary?.distance_km !== null &&
    Number.isFinite(Number(summary.distance_km))
      ? Number(summary.distance_km)
      : null

  const cleanedNote = String(userNote || '').trim().slice(0, 240)

  const snapshot =
    summary && Array.isArray(results) && results.length > 0
      ? {
          summary,
          results,
        }
      : null

  return {
    id: `nota_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
    createdAt: new Date().toISOString(),
    plannedDate: resolvedPlannedDate,
    originText: resolvedOrigin,
    destText: resolvedDest,
    originCoords: isValidCoords(originCoords)
      ? [Number(originCoords[0]), Number(originCoords[1])]
      : null,
    destCoords: isValidCoords(destCoords)
      ? [Number(destCoords[0]), Number(destCoords[1])]
      : null,
    modeKey,
    modeShort: modeMeta.short,
    modeName: option?.mode || modeMeta.full,
    departureTime: depTime,
    dayType: dayType || getDayTypeForDate(resolvedPlannedDate) || 'weekday',
    driverSkill: driverSkill || 'pro',
    selectedRouteId: Number.isFinite(Number(selectedRouteId)) ? Number(selectedRouteId) : 0,
    estimatedArrival,
    durationMin,
    distanceKm,
    pLate,
    lateRiskLevel: lateMeta.level,
    lateRiskSummary: lateMeta.summary,
    weatherCondition,
    weatherTemp,
    pm25Value,
    pm25Text: pm25Part || '—',
    weatherPm25Summary,
    co2Grams: Number.isFinite(Number(option?.co2_grams)) ? Number(option.co2_grams) : null,
    trafficStatus: summary?.traffic_status || '',
    userNote: cleanedNote,
    snapshot,
  }
}

export function formatTripNoteCopyText(note) {
  if (!note) return ''
  const resolvedDate = resolveNotePlannedDate(note)
  const dateLabel = resolvedDate
    ? formatShortDateID(resolvedDate, { includeWeekday: true, includeYearIfDifferent: true })
    : ''
  const schedulePrefix = dateLabel ? `${dateLabel} · ` : ''
  const lines = [
    'NOTA PERJALANAN — SmartCommute',
    `Rute: ${note.originText} → ${note.destText}`,
    `Moda: ${note.modeName || note.modeShort}`,
    `Jadwal: ${schedulePrefix}${note.departureTime} WIB → Est. Tiba ${note.estimatedArrival} WIB (${formatTripDuration(note.durationMin)}${
      note.distanceKm != null ? `, ${note.distanceKm} km` : ''
    })`,
    `Risiko Telat: ${note.lateRiskSummary || getLateRiskMeta(note.pLate).summary}`,
    `Cuaca & Udara: ${note.weatherPm25Summary || note.weatherCondition || '—'}`,
  ]
  if (note.userNote) {
    lines.push(`Catatan: ${note.userNote}`)
  }
  return lines.join('\n')
}

function readStoredNotes() {
  if (typeof window === 'undefined') return []
  try {
    const raw = window.localStorage.getItem(TRIP_NOTES_STORAGE_KEY)
    if (!raw) return []
    const parsed = JSON.parse(raw)
    if (!Array.isArray(parsed)) return []
    return parsed
      .filter((item) => item && typeof item === 'object' && typeof item.id === 'string')
      .map((item) => ({
        ...item,
        plannedDate: resolveNotePlannedDate(item),
      }))
  } catch (err) {
    console.warn('Gagal membaca Nota Perjalanan dari localStorage:', err)
    return []
  }
}

function writeStoredNotes(notes) {
  if (typeof window === 'undefined') return false
  try {
    window.localStorage.setItem(TRIP_NOTES_STORAGE_KEY, JSON.stringify(notes))
    return true
  } catch (err) {
    console.warn('Gagal menyimpan Nota Perjalanan ke localStorage:', err)
    return false
  }
}

export function useTripNotes() {
  const [notes, setNotes] = useState(() => readStoredNotes())

  useEffect(() => {
    if (typeof window === 'undefined') return undefined
    const handleStorage = (e) => {
      if (e.key === TRIP_NOTES_STORAGE_KEY) {
        setNotes(readStoredNotes())
      }
    }
    window.addEventListener('storage', handleStorage)
    return () => window.removeEventListener('storage', handleStorage)
  }, [])

  const addNote = useCallback((notePayload) => {
    const nextNote = notePayload?.id ? notePayload : buildTripNotePayload(notePayload)
    setNotes((prev) => {
      const updated = [nextNote, ...prev].slice(0, MAX_TRIP_NOTES)
      writeStoredNotes(updated)
      return updated
    })
    return nextNote
  }, [])

  const updateNoteDate = useCallback((noteId, nextRawDate) => {
    const normalized = normalizeDateISO(nextRawDate)
    if (!noteId || !normalized) return
    setNotes((prev) => {
      const updated = prev.map((item) =>
        item.id === noteId
          ? {
              ...item,
              plannedDate: normalized,
              dayType: getDayTypeForDate(normalized),
            }
          : item
      )
      writeStoredNotes(updated)
      return updated
    })
  }, [])

  const removeNote = useCallback((noteId) => {
    if (!noteId) return
    setNotes((prev) => {
      const updated = prev.filter((item) => item.id !== noteId)
      writeStoredNotes(updated)
      return updated
    })
  }, [])

  const clearNotes = useCallback(() => {
    setNotes([])
    writeStoredNotes([])
  }, [])

  return {
    notes,
    notesCount: notes.length,
    addNote,
    updateNoteDate,
    removeNote,
    clearNotes,
  }
}
