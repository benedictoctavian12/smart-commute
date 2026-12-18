export const MODE_ORDER = ['krl', 'motorcycle', 'car']

export const MODE_META = {
  krl: {
    short: 'KRL / Transit Rel',
    accent: '#34d399',
    badge: 'text-emerald-300 bg-emerald-500/15 border-emerald-400/35',
    glow: 'rgba(52, 211, 153, 0.25)',
    x: -4.1,
  },
  motorcycle: {
    short: 'Sepeda Motor',
    accent: '#fbbf24',
    badge: 'text-amber-300 bg-amber-500/15 border-amber-400/35',
    glow: 'rgba(251, 191, 36, 0.25)',
    x: 0,
  },
  car: {
    short: 'Mobil Pribadi',
    accent: '#38bdf8',
    badge: 'text-sky-300 bg-sky-500/15 border-sky-400/35',
    glow: 'rgba(56, 189, 248, 0.25)',
    x: 4.1,
  },
}

export const METRIC_CONFIG = [
  { key: 'duration', label: 'Waktu Tempuh', short: 'Waktu', color: '#38bdf8', dx: -1.11 },
  { key: 'p_late', label: 'Risiko Telat', short: 'Telat', color: '#fb7185', dx: -0.37 },
  { key: 'co2', label: 'Emisi CO₂', short: 'CO₂', color: '#fbbf24', dx: 0.37 },
  { key: 'pm25', label: 'Paparan PM2.5', short: 'PM2.5', color: '#a78bfa', dx: 1.11 },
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
