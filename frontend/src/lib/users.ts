import { api } from './api'

export const USER_ROLES = ['Caissier', 'Admin'] as const

export type UserRole = (typeof USER_ROLES)[number]

export interface UserAccount {
  id: string
  email: string
  fullName: string
  roles: string[]
  isActive: boolean
}

export interface CreateUserInput {
  email: string
  fullName: string
  password: string
  role: UserRole
}

export function fetchUsers(signal?: AbortSignal): Promise<UserAccount[]> {
  return api.get<UserAccount[]>('/api/users', { signal })
}

export function createUser(input: CreateUserInput): Promise<UserAccount> {
  return api.post<UserAccount>('/api/users', input)
}

export function setUserStatus(
  id: string,
  isActive: boolean,
): Promise<UserAccount> {
  return api.patch<UserAccount>(`/api/users/${encodeURIComponent(id)}/status`, {
    isActive,
  })
}
