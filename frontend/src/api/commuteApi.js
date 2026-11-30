import { BACKEND_BASE_URL, handleResponse } from './client'

/** Mengambil opsi rute (motor, mobil, transit kereta) dari backend FastAPI */
export async function getRoutePreviewApi(originCoords, destCoords, mode = "car") {
  try {
    const res = await fetch(`${BACKEND_BASE_URL}/api/preview`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ originCoords, destCoords, mode })
    })
    return await handleResponse(res, "Gagal mengambil pratinjau rute.")
  } catch (err) {
    console.error("Route preview fetch error:", err)
    throw err
  }
}

/** Menjalankan kalkulasi DSS, evaluasi keterlambatan, dan emisi ke backend */
export async function analyzeRouteApi(payload) {
  try {
    const res = await fetch(`${BACKEND_BASE_URL}/api/analyze`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload)
    })
    return await handleResponse(res, "Gagal memproses kalkulasi analisis rute.")
  } catch (err) {
    console.error("Analyze route API error:", err)
    throw err
  }
}

/** Fetch live Machine Learning model status, evaluation metrics, and dataset statistics */
export async function fetchMlStatus() {
  try {
    const res = await fetch(`${BACKEND_BASE_URL}/api/ml/status`, {
      method: "GET",
      headers: { "Accept": "application/json" }
    })
    return await handleResponse(res, "Failed to fetch ML engine status.")
  } catch (err) {
    console.error("Fetch ML status error:", err)
    throw err
  }
}

/** Fetch backend health check status (models in memory, CSV datasets, server uptime) */
export async function fetchHealthStatus() {
  try {
    const res = await fetch(`${BACKEND_BASE_URL}/api/health`, {
      method: "GET",
      headers: { "Accept": "application/json" }
    })
    return await handleResponse(res, "Failed to fetch backend health status.")
  } catch (err) {
    console.error("Fetch health status error:", err)
    throw err
  }
}

/** Trigger live dataset weather refresh and multi-model retraining */
export async function triggerMlRetrain() {
  try {
    const res = await fetch(`${BACKEND_BASE_URL}/api/ml/retrain`, {
      method: "POST",
      headers: { "Content-Type": "application/json" }
    })
    return await handleResponse(res, "Failed to retrain ML model.")
  } catch (err) {
    console.error("Trigger ML retrain error:", err)
    throw err
  }
}
