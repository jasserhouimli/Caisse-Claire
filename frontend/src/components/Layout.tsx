import { NavLink, Outlet } from 'react-router-dom'
import './Layout.css'

interface NavItem {
  to: string
  label: string
  end?: boolean
  enabled: boolean
}

const navItems: NavItem[] = [
  { to: '/', label: 'Caisse', end: true, enabled: true },
  { to: '/produits', label: 'Produits', enabled: false },
  { to: '/ventes', label: 'Ventes', enabled: false },
  { to: '/rapports', label: 'Rapports', enabled: false },
]

export function Layout() {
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
      </aside>

      <main className="app-content">
        <Outlet />
      </main>
    </div>
  )
}
