import { fetchApiJson } from './client'

/** Mengambil opsi rute (motor, mobil, transit kereta) dari backend FastAPI */
export async function getRoutePreviewApi(originCoords, destCoords, mode = 'car') {
  return fetchApiJson(
    '/api/preview',
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ originCoords, destCoords, mode }),
    },
    'Gagal mengambil pratinjau rute.',
    25000
  )
}

/** Menjalankan kalkulasi DSS, evaluasi keterlambatan, dan emisi ke backend */
export async function analyzeRouteApi(payload) {
  return fetchApiJson(
    '/api/analyze',
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    },
    'Gagal memproses kalkulasi analisis rute.',
    30000
  )
}

/** Fetch live Machine Learning model status, evaluation metrics, and dataset statistics */
export async function fetchMlStatus() {
  return fetchApiJson(
    '/api/ml/status',
    {
      method: 'GET',
      headers: { Accept: 'application/json' },
    },
    'Failed to fetch ML engine status.',
    20000
  )
}

/** Fetch backend health check status (models in memory, CSV datasets, server uptime) */
export async function fetchHealthStatus() {
  return fetchApiJson(
    '/api/health',
    {
      method: 'GET',
      headers: { Accept: 'application/json' },
    },
    'Failed to fetch backend health status.',
    15000
  )
}

/** Trigger live dataset weather refresh and multi-model retraining */
export async function triggerMlRetrain() {
  return fetchApiJson(
    '/api/ml/retrain',
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
    },
    'Failed to retrain ML model.',
    90000
  )
}
