import { Navigate, Outlet } from 'react-router-dom'

import { useAuth } from '../../hooks/useAuth'
import Loading from './Loading'
import { useT } from '../../i18n/useT'

const GuestRoute = () => {
  const { booting, isAuthenticated } = useAuth()
  const { t } = useT()

  if (booting) return <Loading label={t('preparingSession')} />
  if (isAuthenticated) return <Navigate to="/trips" replace />

  return <Outlet />
}

export default GuestRoute
