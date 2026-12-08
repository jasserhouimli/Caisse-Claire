/**
 * Client API typé de l'application.
 *
 * - URL de base configurable via `VITE_API_URL` (fallback : API locale).
 * - Injecte automatiquement le JWT stocké dans le navigateur.
 * - Normalise les erreurs réseau et HTTP dans une `ApiError`.
 */

const DEFAULT_BASE_URL = 'http://localhost:5140'
const envBaseUrl = import.meta.env.VITE_API_URL

export const API_BASE_URL =
  envBaseUrl && envBaseUrl.trim()
    ? envBaseUrl.trim().replace(/\/+$/, '')
    : DEFAULT_BASE_URL

const TOKEN_STORAGE_KEY = 'poserp.token'

export function getToken(): string | null {
  try {
    return localStorage.getItem(TOKEN_STORAGE_KEY)
  } catch {
    return null
  }
}

export function setToken(token: string | null): void {
  try {
    if (token) {
      localStorage.setItem(TOKEN_STORAGE_KEY, token)
    } else {
      localStorage.removeItem(TOKEN_STORAGE_KEY)
    }
  } catch {
    // Le stockage peut être indisponible (mode privé) : on ignore.
  }
}

export class ApiError extends Error {
  readonly status: number
  readonly payload: unknown

  constructor(status: number, message: string, payload: unknown = null) {
    super(message)
    this.name = 'ApiError'
    this.status = status
    this.payload = payload
  }
}

export interface RequestOptions {
  method?: string
  body?: unknown
  headers?: Record<string, string>
  signal?: AbortSignal
  /** Ajoute l'en-tête Authorization avec le JWT courant. Défaut : true. */
  auth?: boolean
}

function buildUrl(path: string): string {
  if (/^https?:\/\//i.test(path)) {
    return path
  }
  return `${API_BASE_URL}${path.startsWith('/') ? '' : '/'}${path}`
}

async function parseBody(response: Response): Promise<unknown> {
  if (response.status === 204) {
    return null
  }
  const contentType = response.headers.get('content-type') ?? ''
  if (contentType.includes('application/json')) {
    return response.json().catch(() => null)
  }
  const text = await response.text()
  return text === '' ? null : text
}

function extractErrorMessage(status: number, payload: unknown): string {
  if (typeof payload === 'string' && payload.trim()) {
    return payload
  }
  if (payload && typeof payload === 'object') {
    const record = payload as Record<string, unknown>
    if (typeof record.title === 'string') {
      return record.title
    }
    if (typeof record.message === 'string') {
      return record.message
    }
    const errors = record.errors
    if (errors && typeof errors === 'object') {
      const first = Object.values(errors as Record<string, unknown>)[0]
      if (Array.isArray(first) && first.length > 0) {
        return String(first[0])
      }
      if (typeof first === 'string') {
        return first
      }
    }
  }
  return `Requête échouée (HTTP ${status})`
}

export async function apiFetch<T>(
  path: string,
  options: RequestOptions = {},
): Promise<T> {
  const { method = 'GET', body, headers, signal, auth = true } = options

  const requestHeaders: Record<string, string> = {
    Accept: 'application/json',
    ...headers,
  }

  if (body !== undefined) {
    requestHeaders['Content-Type'] = 'application/json'
  }

  if (auth) {
    const token = getToken()
    if (token) {
      requestHeaders.Authorization = `Bearer ${token}`
    }
  }

  let response: Response
  try {
    response = await fetch(buildUrl(path), {
      method,
      headers: requestHeaders,
      body: body === undefined ? undefined : JSON.stringify(body),
      signal,
    })
  } catch (error) {
    if (error instanceof DOMException && error.name === 'AbortError') {
      throw error
    }
    throw new ApiError(
      0,
      'Impossible de joindre le serveur. Vérifiez votre connexion.',
      null,
    )
  }

  const payload = await parseBody(response)

  if (!response.ok) {
    throw new ApiError(
      response.status,
      extractErrorMessage(response.status, payload),
      payload,
    )
  }

  return payload as T
}

export const api = {
  get: <T>(path: string, options: Omit<RequestOptions, 'method' | 'body'> = {}) =>
    apiFetch<T>(path, { ...options, method: 'GET' }),
  post: <T>(
    path: string,
    body?: unknown,
    options: Omit<RequestOptions, 'method' | 'body'> = {},
  ) => apiFetch<T>(path, { ...options, method: 'POST', body }),
  put: <T>(
    path: string,
    body?: unknown,
    options: Omit<RequestOptions, 'method' | 'body'> = {},
  ) => apiFetch<T>(path, { ...options, method: 'PUT', body }),
  patch: <T>(
    path: string,
    body?: unknown,
    options: Omit<RequestOptions, 'method' | 'body'> = {},
  ) => apiFetch<T>(path, { ...options, method: 'PATCH', body }),
  delete: <T>(path: string, options: Omit<RequestOptions, 'method' | 'body'> = {}) =>
    apiFetch<T>(path, { ...options, method: 'DELETE' }),
}
