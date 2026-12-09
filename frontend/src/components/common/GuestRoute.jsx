import { PENDING_INVITATION_TOKEN } from '../../utils/invitation'
import { Navigate, Outlet } from 'react-router-dom'

import { useAuth } from '../../hooks/useAuth'
import Loading from './Loading'
import { useT } from '../../i18n/useT'

const GuestRoute = () => {
  const { booting, isAuthenticated } = useAuth()
  const { t } = useT()

  if (booting) return <Loading label={t('preparingSession')} />
  if (isAuthenticated) {
    const token = sessionStorage.getItem(PENDING_INVITATION_TOKEN)
    return <Navigate to={token ? `/invitations/accept?token=${encodeURIComponent(token)}` : '/trips'} replace />
  }

  return <Outlet />
}

export default GuestRoute
