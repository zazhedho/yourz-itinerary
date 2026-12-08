import { ArrowLeft, Eye, EyeOff, MailCheck, MapPin, Plane, RefreshCw } from 'lucide-react'
import { useState, useEffect } from 'react'
import { Link, useNavigate } from 'react-router-dom'

import { useT } from '../../i18n/useT'
import LanguageSwitch from '../../components/common/LanguageSwitch'
import ErrorBanner from '../../components/common/ErrorBanner'
import GoogleIdentityButton from '../../components/common/GoogleIdentityButton'
import Loading from '../../components/common/Loading'
import { useAuth } from '../../hooks/useAuth'
import useRegisterStatus from '../../hooks/useRegisterStatus'
import authService from '../../services/authService'
import { getErrorMessage } from '../../services/api'
import {
  isPasswordValid,
  passwordRequirements,
  passwordStrength,
  validatePassword,
} from '../../utils/passwordValidation'
import { sanitizeBlurInput, sanitizeLiveInput, sanitizeNoWhitespaceInput } from '../../utils/inputSanitizer'
import { getGoogleClientId } from '../../utils/runtimeConfig'

const isOTPRequiredError = (err) => getErrorMessage(err, '').toLowerCase().includes('otp_code is required')

const getStoredOTPCooldown = () => {
  const expireTime = sessionStorage.getItem('register_otp_cooldown')
  if (!expireTime) return 0

  const remaining = Math.floor((parseInt(expireTime, 10) - Date.now()) / 1000)
  if (remaining > 0) return remaining

  sessionStorage.removeItem('register_otp_cooldown')
  return 0
}

const storeOTPCooldown = (cooldownTime) => {
  sessionStorage.setItem('register_otp_cooldown', Date.now() + cooldownTime * 1000)
}

const Register = () => {
  const { t } = useT()
  const navigate = useNavigate()
  const { error: authError, googleLogin } = useAuth()
  const { enabled, otp_enabled: otpEnabled, loading, error: statusError, retry } = useRegisterStatus()
  const [error, setError] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [showConfirmPassword, setShowConfirmPassword] = useState(false)
  const [googleError, setGoogleError] = useState('')
  const [googleSubmitting, setGoogleSubmitting] = useState(false)
  const [submitting, setSubmitting] = useState(false)
  const [form, setForm] = useState(() => {
    const saved = sessionStorage.getItem('register_form')
    return saved ? JSON.parse(saved) : { name: '', email: '', phone: '', password: '', confirm_password: '', otp_code: '' }
  })
  const [otpStep, setOtpStep] = useState(() => {
    return sessionStorage.getItem('register_otp_step') === 'true'
  })
  const [cooldown, setCooldown] = useState(getStoredOTPCooldown)

  // Sync state to sessionStorage
  useEffect(() => {
    sessionStorage.setItem('register_form', JSON.stringify(form))
  }, [form])

  useEffect(() => {
    sessionStorage.setItem('register_otp_step', otpStep)
  }, [otpStep])

  useEffect(() => {
    let timer
    if (cooldown > 0) {
      timer = setInterval(() => {
        setCooldown((c) => c - 1)
      }, 1000)
    }
    return () => clearInterval(timer)
  }, [cooldown])

  const handleResendOTP = async () => {
    setError('')
    try {
      await requestRegisterOTP()
    } catch (err) {
      setError(getErrorMessage(err, t('auth41')))
    }
  }

  const requestRegisterOTP = async () => {
    const res = await authService.sendRegisterOTP({ email: form.email, phone: form.phone })
    const cooldownTime = res.data?.data?.cooldown || 60
    setCooldown(cooldownTime)
    storeOTPCooldown(cooldownTime)
    setOtpStep(true)
  }

  const handleBackToDetails = () => {
    setError('')
    setOtpStep(false)
    setCooldown(0)
    setForm((current) => ({ ...current, otp_code: '' }))
    sessionStorage.removeItem('register_otp_step')
    sessionStorage.removeItem('register_otp_cooldown')
  }

  const validation = validatePassword(form.password)
  const strength = passwordStrength(validation)
  const passwordMatches = form.confirm_password && form.password === form.confirm_password
  const googleClientId = getGoogleClientId()

  const handleChange = (event) => {
    const { name, value } = event.target
    let sanitized = value
    if (name === 'name') sanitized = sanitizeLiveInput(value)
    else if (name === 'email' || name === 'phone') sanitized = sanitizeNoWhitespaceInput(value)
    setForm((current) => ({ ...current, [name]: sanitized }))
  }

  const handleBlur = (event) => {
    const { name, value } = event.target
    if (name === 'name') {
      setForm((current) => ({ ...current, name: sanitizeBlurInput(value) }))
    }
  }

  const handleOTPChange = (event) => {
    const otpCode = event.target.value.replace(/\D/g, '').slice(0, 6)
    setForm((current) => ({ ...current, otp_code: otpCode }))
  }

  const validateRegistrationDetails = () => {
    if (!form.name.trim()) {
      setError(t('auth42'))
      return false
    }
    if (!form.email.trim()) {
      setError(t('auth43'))
      return false
    }
    if (!form.phone.trim()) {
      setError(t('auth44'))
      return false
    }
    if (!isPasswordValid(validation)) {
      setError(t('auth45'))
      return false
    }
    if (form.password !== form.confirm_password) {
      setError(t('auth46'))
      return false
    }
    return true
  }

  const handleSubmit = async (event) => {
    event.preventDefault()
    setError('')
    if (!otpStep && !validateRegistrationDetails()) return

    setSubmitting(true)
    try {
      if (otpEnabled && !otpStep) {
        await requestRegisterOTP()
        return
      }

      if (otpEnabled && !form.otp_code.trim()) {
        setError(t('auth47'))
        return
      }

      const payload = {
        name: form.name.trim(),
        email: form.email.trim(),
        phone: form.phone.trim(),
        password: form.password,
        ...(form.otp_code.trim() ? { otp_code: form.otp_code.trim() } : {}),
      }
      await authService.register(payload)
      sessionStorage.removeItem('register_form')
      sessionStorage.removeItem('register_otp_step')
      sessionStorage.removeItem('register_otp_cooldown')
      navigate('/login', { replace: true })
    } catch (err) {
      if (!otpStep && isOTPRequiredError(err)) {
        try {
          await requestRegisterOTP()
          return
        } catch (otpErr) {
          setError(getErrorMessage(otpErr, t('auth48')))
          return
        }
      }
      setError(getErrorMessage(err, otpEnabled && !otpStep ? t('auth48') : t('auth49')))
    } finally {
      setSubmitting(false)
    }
  }

  const handleGoogleCredential = async (idToken) => {
    setError('')
    setGoogleError('')
    setGoogleSubmitting(true)
    const ok = await googleLogin(idToken)
    setGoogleSubmitting(false)
    if (ok) navigate('/trips', { replace: true })
  }

  if (loading) {
    return (
      <main className="auth-screen">
        <div className="auth-status-language"><LanguageSwitch /></div>
        <section className="auth-card">
          <h1>{t('auth50')}</h1>
          <Loading label={t('auth50')} />
        </section>
      </main>
    )
  }

  if (statusError) {
    return (
      <main className="auth-screen">
        <div className="auth-status-language"><LanguageSwitch /></div>
        <section className="auth-card">
          <h1>{t('auth51')}</h1>
          <ErrorBanner message={t('auth51')} />
          <button className="button-primary" onClick={retry} type="button">{t('auth52')}</button>
        </section>
      </main>
    )
  }

  if (!enabled) {
    return (
      <main className="auth-screen">
        <div className="auth-status-language"><LanguageSwitch /></div>
        <section className="auth-hero compact">
          <h1>{t('auth53')}</h1>
          <p>{t('auth54')}</p>
        </section>
        <section className="auth-card">
          <ErrorBanner message={statusError || t('auth55')} />
          <Link className="button-primary" to="/login">
            {t('auth1')}
          </Link>
        </section>
      </main>
    )
  }

  return (
    <main className="auth-screen-split auth-screen-register">
      <section className="auth-hero">
        <div className="auth-hero-header">
          <Link to="/login" className="auth-brand-badge">
            <MapPin size={20} />
            <span>{t('auth0')}</span>
          </Link>
          <LanguageSwitch />
        </div>

        <div className="auth-hero-body">
          <h1>{otpStep ? t('auth58') : t('auth59')}</h1>
          <p>
            {otpStep
              ? `${t('auth91')} ${form.email}.`
              : t('auth60')}
          </p>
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
              <h2>{otpStep ? t('auth63') : t('auth64')}</h2>
            </div>
          </div>

          <ErrorBanner message={error || authError || googleError} />

          {!otpStep ? (
            <>
              {googleClientId && (
                <GoogleIdentityButton
                  disabled={submitting || googleSubmitting}
                  onCredential={handleGoogleCredential}
                  onError={setGoogleError}
                  text="signup_with"
                />
              )}

              <div className="auth-fields">
                <label className="input-field-group">
                  <span>{t('auth65')}</span>
                  <input
                    maxLength={100}
                    name="name"
                    placeholder={t('auth66')}
                    value={form.name}
                    onBlur={handleBlur}
                    onChange={handleChange}
                    required
                  />
                </label>

                <label className="input-field-group">
                  <span>{t('auth19')}</span>
                  <input
                    autoComplete="email"
                    maxLength={254}
                    name="email"
                    placeholder={t('authPlaceholder0')}
                    type="email"
                    value={form.email}
                    onChange={handleChange}
                    required
                  />
                </label>

                <label className="input-field-group">
                  <span>{t('auth67')}</span>
                  <input
                    autoComplete="tel"
                    inputMode="tel"
                    maxLength={15}
                    name="phone"
                    placeholder={t('authPlaceholder2')}
                    value={form.phone}
                    onChange={handleChange}
                    required
                  />
                </label>

                <label className="input-field-group">
                  <span>{t('auth6')}</span>
                  <div className="password-field">
                    <input
                      autoComplete="new-password"
                      maxLength={64}
                      name="password"
                      placeholder={t('auth30')}
                      type={showPassword ? 'text' : 'password'}
                      value={form.password}
                      onChange={handleChange}
                      required
                    />
                    <button
                      type="button"
                      className="password-toggle-btn"
                      onClick={() => setShowPassword(!showPassword)}
                      aria-label={showPassword ? t('auth9') : t('auth10')} aria-pressed={showPassword}
                      
                    >
                      {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                    </button>
                  </div>
                </label>

                {form.password && (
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

                <label className="input-field-group">
                  <span>{t('auth31')}</span>
                  <div className="password-field">
                    <input
                      autoComplete="new-password"
                      maxLength={64}
                      name="confirm_password"
                      placeholder={t('auth33')}
                      type={showConfirmPassword ? 'text' : 'password'}
                      value={form.confirm_password}
                      onChange={handleChange}
                      required
                    />
                    <button
                      type="button"
                      className="password-toggle-btn"
                      onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                      aria-label={showConfirmPassword ? t('auth9') : t('auth10')} aria-pressed={showConfirmPassword}
                      
                    >
                      {showConfirmPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                    </button>
                  </div>
                </label>

                {form.confirm_password && (
                  <div className={`password-match-note ${passwordMatches ? 'valid' : ''}`}>
                    {passwordMatches ? t('auth34') : t('auth35')}
                  </div>
                )}
              </div>
            </>
          ) : (
            <div className="otp-step-container">
              <div className="otp-spotlight">
                <div className="otp-icon-shell">
                  <MailCheck size={28} />
                </div>
                <div className="otp-copy">
                  <h3>{t('auth69')}</h3>
                  <p>{t('auth70')}</p>
                  <span>{form.email}</span>
                </div>
              </div>
              <label className="otp-code-field">
                <span>{t('auth71')}</span>
                <input
                  autoComplete="one-time-code"
                  inputMode="numeric"
                  maxLength={6}
                  name="otp_code"
                  value={form.otp_code}
                  onChange={handleOTPChange}
                  placeholder={t('authPlaceholder3')}
                  required
                />
              </label>
              <div className="otp-actions">
                <button
                  type="button"
                  className={`button-secondary otp-resend-button ${cooldown > 0 ? 'cooldown' : ''}`}
                  onClick={handleResendOTP}
                  disabled={cooldown > 0}
                >
                  <RefreshCw size={16} />
                  {cooldown > 0 ? `${t('auth93')} ${cooldown}s` : t('auth72')}
                </button>
                <button className="button-text" onClick={handleBackToDetails} type="button">
                  <ArrowLeft size={16} />
                  {t('auth73')}
                </button>
              </div>
            </div>
          )}

          <button className="button-primary button-auth-submit" disabled={submitting} type="submit">
            {submitting ? (otpStep ? t('auth74') : t('auth11')) : otpStep ? t('auth75') : t('auth62')}
          </button>

          <div className="auth-footer-prompt">
            <span>{t('auth76')}</span>{' '}
            <Link to="/login" className="auth-footer-link">
              {t('auth77')}
            </Link>
          </div>
        </form>
      </div>
    </main>
  )
}

export default Register
