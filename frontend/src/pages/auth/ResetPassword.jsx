import { useState } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import { Eye, EyeOff, MapPin, Plane } from 'lucide-react'

import { useT } from '../../i18n/useT'
import LanguageSwitch from '../../components/common/LanguageSwitch'
import ErrorBanner from '../../components/common/ErrorBanner'
import { getErrorMessage } from '../../services/api'
import authService from '../../services/authService'
import {
  isPasswordValid,
  passwordRequirements,
  passwordStrength,
  validatePassword,
} from '../../utils/passwordValidation'

const ResetPassword = () => {
  const { t } = useT()
  const [params] = useSearchParams()
  const navigate = useNavigate()
  const [form, setForm] = useState({ newPassword: '', confirmPassword: '' })
  const [showPassword, setShowPassword] = useState(false)
  const [showConfirmPassword, setShowConfirmPassword] = useState(false)
  const [error, setError] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const token = params.get('token') || ''
  const validation = validatePassword(form.newPassword)
  const strength = passwordStrength(validation)
  const passwordMatches = form.confirmPassword && form.newPassword === form.confirmPassword

  const handleChange = (event) => {
    setForm((current) => ({ ...current, [event.target.name]: event.target.value }))
  }

  const handleSubmit = async (event) => {
    event.preventDefault()

    if (!isPasswordValid(validation)) {
      setError(t('auth38'))
      return
    }
    if (!passwordMatches) {
      setError(t('auth39'))
      return
    }

    setSubmitting(true)
    setError('')
    try {
      await authService.resetPassword({ token, new_password: form.newPassword })
      navigate('/login', { replace: true })
    } catch (err) {
      setError(getErrorMessage(err, t('auth40')))
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <main className="auth-screen-split auth-screen-recovery auth-screen-reset">
      <section className="auth-hero">
        <div className="auth-hero-header">
          <Link to="/login" className="auth-brand-badge">
            <MapPin size={20} />
            <span>{t('auth0')}</span>
          </Link>
          <LanguageSwitch />
        </div>

        <div className="auth-hero-body">
          <h1>{t('auth26')}</h1>
          <p>{t('auth27')}</p>
        </div>

        <div className="auth-route" aria-hidden="true">
          <span className="auth-route-track" />
          <span className="auth-route-point start">
            <MapPin size={14} />
          </span>
          <span className="auth-route-point middle">
            <MapPin size={14} />
          </span>
          <span className="auth-route-point end">
            <MapPin size={14} />
          </span>
          <span className="auth-route-traveler">
            <Plane size={18} />
          </span>
        </div>
      </section>

      <div className="auth-form-wrapper">
        <form className="auth-card" onSubmit={handleSubmit}>
          <div className="auth-card-header">
            <div>
              <h2>{t('auth28')}</h2>
            </div>
          </div>

          <ErrorBanner message={error} />
          {!token && <ErrorBanner message={t('auth29')} />}

          <div className="auth-fields">
            <label>
              {t('auth25')}
              <div className="password-field">
                <input
                  autoComplete="new-password"
                  disabled={!token}
                  maxLength={64}
                  name="newPassword"
                  placeholder={t('auth30')}
                  type={showPassword ? 'text' : 'password'}
                  value={form.newPassword}
                  onChange={handleChange}
                  required
                />
                <button
                  type="button"
                  className="password-toggle-btn"
                  disabled={!token}
                  onClick={() => setShowPassword((current) => !current)}
                  aria-label={showPassword ? t('auth9') : t('auth10')} aria-pressed={showPassword}
                >
                  {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                </button>
              </div>
            </label>

            {form.newPassword && (
              <div className="password-validation-card">
                <div className="password-meter-row">
                  <div className="password-meter">
                    <span className={`password-strength-${strength}`} />
                  </div>
                  <strong>{t(['', 'auth83', 'auth83', 'auth84', 'auth85', 'auth86'][strength])}</strong>
                </div>
                <div className="password-requirements">
                  {passwordRequirements.map(([key]) => (
                    <span className={validation[key] ? 'valid' : ''} key={key}>
                      {t({ minLength: 'auth78', hasLowercase: 'auth79', hasUppercase: 'auth80', hasNumber: 'auth81', hasSymbol: 'auth82' }[key])}
                    </span>
                  ))}
                </div>
              </div>
            )}

            <label>
              {t('auth31')}
              <div className="password-field">
                <input
                  autoComplete="new-password"
                  disabled={!token}
                  maxLength={64}
                  name="confirmPassword"
                  placeholder={t('auth32')}
                  type={showConfirmPassword ? 'text' : 'password'}
                  value={form.confirmPassword}
                  onChange={handleChange}
                  required
                />
                <button
                  type="button"
                  className="password-toggle-btn"
                  disabled={!token}
                  onClick={() => setShowConfirmPassword((current) => !current)}
                  aria-label={showConfirmPassword ? t('auth9') : t('auth10')} aria-pressed={showConfirmPassword}
                >
                  {showConfirmPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                </button>
              </div>
            </label>

            {form.confirmPassword && (
              <div className={`password-match-note ${passwordMatches ? 'valid' : ''}`}>
                {passwordMatches ? t('auth34') : t('auth35')}
              </div>
            )}
          </div>

          <button className="button-primary button-auth-submit" disabled={submitting || !token} type="submit">
            {submitting ? t('auth36') : t('auth37')}
          </button>

          <div className="auth-footer-prompt">
            <Link to="/login" className="auth-footer-link">
              {t('auth22')}
            </Link>
          </div>
        </form>
      </div>
    </main>
  )
}

export default ResetPassword
