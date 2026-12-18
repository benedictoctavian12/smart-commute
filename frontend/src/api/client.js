export const BACKEND_BASE_URL = (import.meta.env.VITE_API_BASE_URL ?? "").replace(/\/+$/, "")

export async function handleResponse(res, defaultErrorMsg) {
  if (!res.ok) {
    const errorData = await res.json().catch(() => ({}))
    throw new Error(errorData.detail || defaultErrorMsg)
  }
  return await res.json()
}