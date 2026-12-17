import { createBrowserRouter } from 'react-router-dom'
import { Layout } from './components/Layout'
import { CaissePage } from './pages/CaissePage'
import { LoginPage } from './pages/LoginPage'
import { NotFoundPage } from './pages/NotFoundPage'
import { ProduitsPage } from './pages/ProduitsPage'

export const router = createBrowserRouter([
  { path: '/login', element: <LoginPage /> },
  {
    path: '/',
    element: <Layout />,
    children: [
      { index: true, element: <CaissePage /> },
      { path: 'produits', element: <ProduitsPage /> },
      { path: '*', element: <NotFoundPage /> },
    ],
  },
])
