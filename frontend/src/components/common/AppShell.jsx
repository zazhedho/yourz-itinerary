import { CalendarDays, Plus, UserRound } from 'lucide-react'
import { Link, NavLink, Outlet } from 'react-router-dom'

import { useAuth } from '../../hooks/useAuth'
import { useT } from '../../i18n/useT'
import BrandMark from './BrandMark'

const AppShell = () => {
  const { user } = useAuth()
  const { t } = useT()

  return (
    <div className="app-shell">
      <div className="shell-chrome">
        <Link className="shell-brand" to="/trips"><BrandMark size={34} /><span>Yourz Itinerary</span></Link>
        <nav className="shell-nav" aria-label={t('primaryNavigation')}>
          <NavLink end to="/trips"><CalendarDays size={20} /><span>{t('trips')}</span></NavLink>
          <NavLink end to="/trips/new"><Plus size={22} /><span>{t('new')}</span></NavLink>
          <NavLink end to="/account"><UserRound size={20} /><span>{t('account')}</span></NavLink>
        </nav>
      </div>
      <main className="app-main"><Outlet context={{ user }} /></main>
    </div>
  )
}

export default AppShell
