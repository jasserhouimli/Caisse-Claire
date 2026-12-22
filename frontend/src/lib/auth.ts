import { api, setToken } from './api'

const USER_STORAGE_KEY = 'poserp.user'

export const ADMIN_ROLE = 'Admin'

export interface AuthUser {
  id: string
  email: string
  roles: string[]
}

export function hasRole(user: AuthUser | null, role: string): boolean {
  return user?.roles.includes(role) ?? false
}

interface LoginResponse {
  token: string
  expiresAt: string
  user: AuthUser
}

export async function login(email: string, password: string): Promise<AuthUser> {
  const response = await api.post<LoginResponse>(
    '/api/auth/login',
    { email, password },
    { auth: false },
  )

  setToken(response.token)
  storeUser(response.user)
  return response.user
}

export function getStoredUser(): AuthUser | null {
  try {
    const raw = localStorage.getItem(USER_STORAGE_KEY)
    if (!raw) {
      return null
    }

    const parsed: unknown = JSON.parse(raw)
    if (
      parsed &&
      typeof parsed === 'object' &&
      typeof (parsed as Record<string, unknown>).id === 'string' &&
      typeof (parsed as Record<string, unknown>).email === 'string' &&
      Array.isArray((parsed as Record<string, unknown>).roles)
    ) {
      return parsed as AuthUser
    }
  } catch {
    // Stockage indisponible ou valeur corrompue : on repart comme non connecté.
  }

  return null
}

function storeUser(user: AuthUser): void {
  try {
    localStorage.setItem(USER_STORAGE_KEY, JSON.stringify(user))
  } catch {
    // Stockage indisponible : le jeton suffit pour les appels API.
  }
}

export function clearSession(): void {
  setToken(null)
  try {
    localStorage.removeItem(USER_STORAGE_KEY)
  } catch {
    // Stockage indisponible : rien à nettoyer.
  }
}
