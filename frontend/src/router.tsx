import { createBrowserRouter } from 'react-router-dom'
import { Layout } from './components/Layout'
import { RequireAdmin, RequireAuth } from './components/RouteGuards'
import { CaissePage } from './pages/CaissePage'
import { ComptesPage } from './pages/ComptesPage'
import { LoginPage } from './pages/LoginPage'
import { NotFoundPage } from './pages/NotFoundPage'
import { ProduitsPage } from './pages/ProduitsPage'

export const router = createBrowserRouter([
  { path: '/login', element: <LoginPage /> },
  {
    path: '/',
    element: (
      <RequireAuth>
        <Layout />
      </RequireAuth>
    ),
    children: [
      { index: true, element: <CaissePage /> },
      {
        path: 'produits',
        element: (
          <RequireAdmin>
            <ProduitsPage />
          </RequireAdmin>
        ),
      },
      {
        path: 'comptes',
        element: (
          <RequireAdmin>
            <ComptesPage />
          </RequireAdmin>
        ),
      },
      { path: '*', element: <NotFoundPage /> },
    ],
  },
])
