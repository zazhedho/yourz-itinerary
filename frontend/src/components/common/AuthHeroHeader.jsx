import { Link } from 'react-router-dom'

import { useT } from '../../i18n/useT'
import BrandMark from './BrandMark'
import LanguageSwitch from './LanguageSwitch'

// Brand badge and language switch shared by every auth screen's hero panel.
const AuthHeroHeader = () => {
  const { t } = useT()

  return (
    <div className="auth-hero-header">
      <Link to="/login" className="auth-brand-badge">
        <BrandMark size={36} />
        <span>{t('auth0')}</span>
      </Link>
      <LanguageSwitch />
    </div>
  )
}

export default AuthHeroHeader
