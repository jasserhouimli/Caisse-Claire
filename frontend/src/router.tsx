import { createBrowserRouter } from 'react-router-dom'
import { Layout } from './components/Layout'
import { CaissePage } from './pages/CaissePage'
import { NotFoundPage } from './pages/NotFoundPage'
import { ProduitsPage } from './pages/ProduitsPage'

export const router = createBrowserRouter([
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
