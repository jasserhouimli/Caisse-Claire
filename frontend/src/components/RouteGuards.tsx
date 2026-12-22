import type { ReactNode } from 'react'
import { Navigate } from 'react-router-dom'
import { getToken } from '../lib/api'
import { ADMIN_ROLE, getStoredUser, hasRole } from '../lib/auth'
import { AccessDeniedPage } from '../pages/AccessDeniedPage'

export function RequireAuth({ children }: { children: ReactNode }) {
  if (!getToken() || !getStoredUser()) {
    return <Navigate to="/login" replace />
  }

  return children
}

export function RequireAdmin({ children }: { children: ReactNode }) {
  const user = getStoredUser()
  if (!getToken() || !user) {
    return <Navigate to="/login" replace />
  }

  if (!hasRole(user, ADMIN_ROLE)) {
    return <AccessDeniedPage />
  }

  return children
}
