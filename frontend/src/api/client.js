export const BACKEND_BASE_URL = (import.meta.env.VITE_API_BASE_URL ?? '').replace(/\/+$/, '')

export async function handleResponse(res, defaultErrorMsg) {
  if (!res.ok) {
    const errorData = await res.json().catch(() => ({}))
    const detail =
      typeof errorData?.detail === 'string'
        ? errorData.detail
        : Array.isArray(errorData?.detail)
          ? errorData.detail.map((item) => item?.msg).filter(Boolean).join('; ')
          : null
    throw new Error(detail || `${defaultErrorMsg} (HTTP ${res.status})`)
  }
  return await res.json()
}

export async function fetchApiJson(path, options = {}, defaultErrorMsg = 'Permintaan API gagal.', timeoutMs = 25000) {
  const controller = new AbortController()
  const timer = setTimeout(() => controller.abort(), timeoutMs)
  try {
    const res = await fetch(`${BACKEND_BASE_URL}${path}`, {
      ...options,
      signal: controller.signal,
    })
    return await handleResponse(res, defaultErrorMsg)
  } catch (err) {
    if (err?.name === 'AbortError') {
      throw new Error('Koneksi ke server terlalu lambat (timeout). Silakan coba lagi.', { cause: err })
    }
    if (err instanceof TypeError) {
      throw new Error('Tidak dapat terhubung ke server API. Periksa koneksi internet Anda.', { cause: err })
    }
    throw err
  } finally {
    clearTimeout(timer)
  }
}