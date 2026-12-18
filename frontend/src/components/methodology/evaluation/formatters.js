export function toSafeNumber(val, fallback = 0) {
  if (val === null || val === undefined || val === '') return fallback
  const num = Number(val)
  return Number.isFinite(num) ? num : fallback
}

export function formatFixedMetric(val, digits = 2, fallback = 0) {
  return toSafeNumber(val, fallback).toFixed(digits)
}

export function formatSafeInt(val, fallback = 0) {
  return Math.max(0, Math.round(toSafeNumber(val, fallback)))
}

export function formatTimestamp(isoStr) {
  if (!isoStr) return 'N/A'
  try {
    const date = new Date(isoStr)
    if (Number.isNaN(date.getTime())) return String(isoStr)
    return date.toLocaleString('en-US', {
      year: 'numeric',
      month: 'short',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
    })
  } catch {
    return String(isoStr)
  }
}
