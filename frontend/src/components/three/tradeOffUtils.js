export const MODE_ORDER = ['krl', 'motorcycle', 'car']

export const MODE_META = {
  krl: {
    short: 'KRL / Transit Rel',
    accent: '#10b981',
    badge: 'text-emerald-300 bg-emerald-500/10 border-emerald-500/25',
    glow: 'rgba(16, 185, 129, 0.14)',
    x: -4.1,
  },
  motorcycle: {
    short: 'Sepeda Motor',
    accent: '#f59e0b',
    badge: 'text-amber-300 bg-amber-500/10 border-amber-500/25',
    glow: 'rgba(245, 158, 11, 0.14)',
    x: 0,
  },
  car: {
    short: 'Mobil Pribadi',
    accent: '#a1a1aa',
    badge: 'text-zinc-200 bg-white/[0.06] border-white/15',
    glow: 'rgba(255, 255, 255, 0.08)',
    x: 4.1,
  },
}

export const METRIC_CONFIG = [
  { key: 'duration', label: 'Waktu Tempuh', short: 'Waktu', color: '#10b981', dx: -1.11 },
  { key: 'p_late', label: 'Risiko Telat', short: 'Risiko Telat', color: '#f59e0b', dx: -0.37 },
  { key: 'co2', label: 'Emisi CO₂', short: 'Emisi CO₂', color: '#a1a1aa', dx: 0.37 },
  { key: 'pm25', label: 'Paparan PM2.5', short: 'PM2.5', color: '#d4d4d8', dx: 1.11 },
]

export function safeNum(value, fallback = 0) {
  if (value === null || value === undefined || value === '') return fallback
  const n = Number(value)
  return Number.isFinite(n) ? n : fallback
}

export function parsePm25(aqiRisk) {
  if (!aqiRisk) return 0
  const match = String(aqiRisk).match(/\(([\d.]+)\s*µg\/m³/i)
  return match ? safeNum(parseFloat(match[1]), 0) : 0
}

export function computeDssPenalty(opt) {
  if (!opt) return 0
  const pLate = safeNum(opt.p_late, 0)
  const co2 = safeNum(opt.co2_grams, 0)
  return Number((pLate * 0.65 + (co2 / 1000) * 0.35).toFixed(3))
}

export function formatDurationCompact(totalMinutes) {
  const rounded = Math.max(0, Math.round(safeNum(totalMinutes, 0)))
  if (rounded < 60) return `${rounded} mnt`
  const h = Math.floor(rounded / 60)
  const m = rounded % 60
  return m > 0 ? `${h}j ${m}m` : `${h}j`
}
