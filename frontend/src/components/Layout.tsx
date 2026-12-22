import { useState } from 'react'
import type { ReactNode } from 'react'
import { NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom'
import { clearSession, getStoredUser } from '../lib/auth'
import type { AuthUser } from '../lib/auth'
import { useTheme } from '../hooks/useTheme'
import './Layout.css'

const pageTitles: Record<string, string> = {
  '/': 'Caisse',
  '/produits': 'Produits',
}

interface NavItem {
  to: string
  label: string
  end?: boolean
  enabled: boolean
  icon: ReactNode
}

interface NavGroup {
  label: string
  items: NavItem[]
}

const navGroups: NavGroup[] = [
  {
    label: 'Exploitation',
    items: [
      { to: '/', label: 'Caisse', end: true, enabled: true, icon: <CartIcon /> },
      { to: '/produits', label: 'Produits', enabled: true, icon: <BoxIcon /> },
    ],
  },
  {
    label: 'Pilotage',
    items: [
      { to: '/ventes', label: 'Ventes', enabled: false, icon: <ReceiptIcon /> },
      { to: '/rapports', label: 'Rapports', enabled: false, icon: <ChartIcon /> },
    ],
  },
]

export function Layout() {
  const navigate = useNavigate()
  const location = useLocation()
  const [user, setUser] = useState<AuthUser | null>(() => getStoredUser())
  const { theme, toggleTheme } = useTheme()
  const pageTitle = pageTitles[location.pathname] ?? 'Page introuvable'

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
          <span className="app-brand__name">Caisse Claire</span>
        </div>

        <nav className="app-nav" aria-label="Navigation principale">
          {navGroups.map((group) => (
            <div key={group.label} className="app-nav__group">
              <p className="app-nav__label">{group.label}</p>
              {group.items.map((item) =>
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
                    <span className="app-nav__item">
                      <span className="app-nav__icon" aria-hidden="true">
                        {item.icon}
                      </span>
                      {item.label}
                    </span>
                  </NavLink>
                ) : (
                  <span
                    key={item.to}
                    className="app-nav__link app-nav__link--disabled"
                    aria-disabled="true"
                  >
                    <span className="app-nav__item">
                      <span className="app-nav__icon" aria-hidden="true">
                        {item.icon}
                      </span>
                      {item.label}
                    </span>
                    <small>bientôt</small>
                  </span>
                ),
              )}
            </div>
          ))}
        </nav>
      </aside>

      <div className="app-main">
        <header className="app-topbar">
          <div className="app-topbar__crumbs">
            <span className="app-topbar__root">Caisse Claire</span>
            <span className="app-topbar__sep" aria-hidden="true">
              /
            </span>
            <span className="app-topbar__current">{pageTitle}</span>
          </div>

          <div className="app-topbar__actions">
            <button
              type="button"
              className="app-topbar__theme"
              onClick={toggleTheme}
              aria-label={
                theme === 'dark'
                  ? 'Activer le mode clair'
                  : 'Activer le mode sombre'
              }
              title={
                theme === 'dark'
                  ? 'Activer le mode clair'
                  : 'Activer le mode sombre'
              }
            >
              {theme === 'dark' ? <SunIcon /> : <MoonIcon />}
            </button>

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
                    className="app-user__action app-user__action--icon"
                    onClick={handleLogout}
                    aria-label="Se déconnecter"
                    title="Se déconnecter"
                  >
                    <LogoutIcon />
                  </button>
                </>
              ) : (
                <NavLink to="/login" className="app-user__action">
                  Se connecter
                </NavLink>
              )}
            </div>
          </div>
        </header>

        <main className="app-content">
          <Outlet />
        </main>
      </div>
    </div>
  )
}

function IconBase({ children }: { children: ReactNode }) {
  return (
    <svg
      viewBox="0 0 24 24"
      width="18"
      height="18"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.7"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      {children}
    </svg>
  )
}

function CartIcon() {
  return (
    <IconBase>
      <path d="M4 5h2l2 10h10l2-7H7" />
      <circle cx="9" cy="19" r="1.4" fill="currentColor" stroke="none" />
      <circle cx="17" cy="19" r="1.4" fill="currentColor" stroke="none" />
    </IconBase>
  )
}

function BoxIcon() {
  return (
    <IconBase>
      <path d="M12 3 4 7.5v9L12 21l8-4.5v-9L12 3Z" />
      <path d="M4 7.5 12 12l8-4.5M12 12v9" />
    </IconBase>
  )
}

function ReceiptIcon() {
  return (
    <IconBase>
      <path d="M6 3h12v18l-3-2-3 2-3-2-3 2V3Z" />
      <path d="M9 8h6M9 12h6" />
    </IconBase>
  )
}

function ChartIcon() {
  return (
    <IconBase>
      <path d="M4 20V11M10 20V4M16 20v-6" />
      <path d="M2 20h20" />
    </IconBase>
  )
}

function LogoutIcon() {
  return (
    <IconBase>
      <path d="M10 4H6a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h4" />
      <path d="M15 8l4 4-4 4M19 12H9" />
    </IconBase>
  )
}

function SunIcon() {
  return (
    <IconBase>
      <circle cx="12" cy="12" r="4" />
      <path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4" />
    </IconBase>
  )
}

function MoonIcon() {
  return (
    <IconBase>
      <path d="M20 14.5A8 8 0 0 1 9.5 4a8 8 0 1 0 10.5 10.5Z" />
    </IconBase>
  )
}
