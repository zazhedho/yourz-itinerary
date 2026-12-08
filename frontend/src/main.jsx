import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { createBrowserRouter, RouterProvider } from 'react-router-dom'

import 'leaflet/dist/leaflet.css'
import './styles/theme.css'
import './styles/auth.css'
import './styles/shell.css'
import './styles/trips.css'
import './styles/timeline.css'
import './styles/map.css'
import './styles/forms.css'
import './styles/account.css'

import App from './App'
import { I18nProvider } from './i18n/I18nProvider'
import { AuthProvider } from './contexts/AuthProvider'

const router = createBrowserRouter([{ path: '*', element: <AuthProvider><App /></AuthProvider> }])

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <I18nProvider>
      <RouterProvider router={router} />
    </I18nProvider>
  </StrictMode>,
)
