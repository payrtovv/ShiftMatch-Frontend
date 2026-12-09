export const API = (import.meta.env?.VITE_API_URL ?? 'http://localhost:8000/api').replace(/\/$/, '')
export const TOKEN_KEY = 'shiftmatch.token'

export class ApiError extends Error {
  constructor(status, fields) {
    super('No se pudo completar la solicitud.')
    this.status = status
    this.fields = fields
  }
}

export async function api(path, { method = 'GET', body, publicRequest = false, signal } = {}) {
  const token = publicRequest ? null : localStorage.getItem(TOKEN_KEY)
  let response
  try {
    response = await fetch(`${API}${path}`, {
      method, signal,
      headers: { ...(body !== undefined ? { 'Content-Type': 'application/json' } : {}),
        ...(token ? { Authorization: `Token ${token}` } : {}) },
      ...(body !== undefined ? { body: JSON.stringify(body) } : {}),
    })
  } catch (error) {
    if (error.name === 'AbortError') throw error
    throw new ApiError(0, { non_field_errors: ['No se pudo conectar con el servidor. Comprueba que Django esté iniciado.'] })
  }
  if (response.status === 401 && token && token === localStorage.getItem(TOKEN_KEY)) {
    localStorage.removeItem(TOKEN_KEY)
    window.dispatchEvent(new Event('shiftmatch:expired'))
  }
  let data = null
  if (response.status !== 204) {
    try { data = await response.json() }
    catch (error) {
      if (error.name === 'AbortError') throw error
      throw new ApiError(response.status, { detail: 'Respuesta inesperada del servidor.' })
    }
  }
  if (!response.ok) throw new ApiError(response.status, data)
  return data
}
