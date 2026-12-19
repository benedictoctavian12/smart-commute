const WEEKDAY_SHORT_ID = ['Min', 'Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab']
const MONTH_SHORT_ID = [
  'Jan',
  'Feb',
  'Mar',
  'Apr',
  'Mei',
  'Jun',
  'Jul',
  'Agu',
  'Sep',
  'Okt',
  'Nov',
  'Des',
]

export function getTodayDateISO() {
  const now = new Date()
  const y = now.getFullYear()
  const m = String(now.getMonth() + 1).padStart(2, '0')
  const d = String(now.getDate()).padStart(2, '0')
  return `${y}-${m}-${d}`
}

export function normalizeDateISO(rawDate) {
  if (!rawDate) return null
  const match = String(rawDate).trim().match(/^(\d{4})-(\d{2})-(\d{2})/)
  if (!match) return null
  const y = Number(match[1])
  const m = Number(match[2])
  const d = Number(match[3])
  const dt = new Date(y, m - 1, d)
  if (
    Number.isNaN(dt.getTime()) ||
    dt.getFullYear() !== y ||
    dt.getMonth() !== m - 1 ||
    dt.getDate() !== d
  ) {
    return null
  }
  return `${match[1]}-${match[2]}-${match[3]}`
}

export function parseLocalDate(isoDate) {
  const normalized = normalizeDateISO(isoDate)
  if (!normalized) return null
  const [y, m, d] = normalized.split('-').map(Number)
  return new Date(y, m - 1, d)
}

export function getDayTypeForDate(isoDate) {
  const dt = parseLocalDate(isoDate)
  if (!dt) return 'weekday'
  const dow = dt.getDay()
  return dow === 0 || dow === 6 ? 'weekend' : 'weekday'
}

export function getDateDayOffset(isoDate) {
  const target = parseLocalDate(isoDate)
  if (!target) return null
  const now = new Date()
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate())
  const diffMs = target.getTime() - today.getTime()
  return Math.round(diffMs / 86400000)
}

export function formatShortDateID(
  isoDate,
  { includeWeekday = false, includeYearIfDifferent = true } = {}
) {
  const dt = parseLocalDate(isoDate)
  if (!dt) return ''
  const dayName = WEEKDAY_SHORT_ID[dt.getDay()]
  const dayNum = dt.getDate()
  const monthName = MONTH_SHORT_ID[dt.getMonth()]
  const currentYear = new Date().getFullYear()
  const yearSuffix =
    includeYearIfDifferent && dt.getFullYear() !== currentYear ? ` ${dt.getFullYear()}` : ''
  const datePart = `${dayNum} ${monthName}${yearSuffix}`
  return includeWeekday ? `${dayName}, ${datePart}` : datePart
}

export function getRelativeDateBadge(isoDate) {
  const diff = getDateDayOffset(isoDate)
  if (diff === null) return null
  if (diff < 0) return { label: 'Lewat', tone: 'muted' }
  if (diff === 0) return { label: 'Hari ini', tone: 'emerald' }
  if (diff === 1) return { label: 'Besok', tone: 'emerald' }
  if (diff <= 21) return { label: `H-${diff}`, tone: 'emerald' }
  if (diff <= 60) return { label: 'Bulan depan', tone: 'amber' }
  return { label: `H-${diff}`, tone: 'amber' }
}
