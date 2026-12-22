import { useState } from 'react'
import { NavLink, Outlet, useNavigate } from 'react-router-dom'
import { clearSession, getStoredUser } from '../lib/auth'
import type { AuthUser } from '../lib/auth'
import './Layout.css'

interface NavItem {
  to: string
  label: string
  end?: boolean
  enabled: boolean
}

const navItems: NavItem[] = [
  { to: '/', label: 'Caisse', end: true, enabled: true },
  { to: '/produits', label: 'Produits', enabled: true },
  { to: '/ventes', label: 'Ventes', enabled: false },
  { to: '/rapports', label: 'Rapports', enabled: false },
]

export function Layout() {
  const navigate = useNavigate()
  const [user, setUser] = useState<AuthUser | null>(() => getStoredUser())

  function handleLogout() {
    clearSession()
    setUser(null)
    navigate('/login')
  }

  return (
    <div className="app-shell">
      <aside className="app-sidebar">
        <div className="app-brand">
          <span className="app-brand__mark" aria-hidden="true">
            CC
          </span>
          <span className="app-brand__text">
            <span className="app-brand__name">Caisse Claire</span>
            <span className="app-brand__sub">Point de vente</span>
          </span>
        </div>

        <nav className="app-nav" aria-label="Navigation principale">
          {navItems.map((item) =>
            item.enabled ? (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.end}
                className={({ isActive }) =>
                  isActive
                    ? 'app-nav__link app-nav__link--active'
                    : 'app-nav__link'
                }
              >
                {item.label}
              </NavLink>
            ) : (
              <span
                key={item.to}
                className="app-nav__link app-nav__link--disabled"
                aria-disabled="true"
              >
                {item.label}
                <small>bientôt</small>
              </span>
            ),
          )}
        </nav>

        <div className="app-user">
          {user ? (
            <>
              <div className="app-user__info">
                <span className="app-user__avatar" aria-hidden="true">
                  {user.email.slice(0, 1).toUpperCase()}
                </span>
                <div className="app-user__text">
                  <span className="app-user__email">{user.email}</span>
                  {user.roles.length > 0 && (
                    <span className="app-user__role">
                      {user.roles.join(', ')}
                    </span>
                  )}
                </div>
              </div>
              <button
                type="button"
                className="app-user__action"
                onClick={handleLogout}
              >
                Se déconnecter
              </button>
            </>
          ) : (
            <NavLink to="/login" className="app-user__action">
              Se connecter
            </NavLink>
          )}
        </div>
      </aside>

      <main className="app-content">
        <Outlet />
      </main>
    </div>
  )
}
