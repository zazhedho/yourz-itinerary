import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import ErrorBanner from '../../components/common/ErrorBanner'
import { useT } from '../../i18n/useT'
import accountService from '../../services/accountService'
import { isPasswordValid, passwordRequirements, passwordStrength, validatePassword } from '../../utils/passwordValidation'

const ChangePassword = () => {
  const { t } = useT()
  const navigate = useNavigate()
  const [form, setForm] = useState({ old_password: '', new_password: '', confirm_password: '' })
  const [error, setError] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const validation = validatePassword(form.new_password)
  const strength = passwordStrength(validation)
  const matches = form.confirm_password && form.new_password === form.confirm_password
  const change = (event) => setForm((current) => ({ ...current, [event.target.name]: event.target.value }))
  const save = async (event) => {
    event.preventDefault()
    if (!isPasswordValid(validation)) { setError(t('auth38')); return }
    if (!matches) { setError(t('auth39')); return }
    setSubmitting(true); setError('')
    try { await accountService.changePassword({ old_password: form.old_password, new_password: form.new_password }); navigate('/account') }
    catch { setError(t('passwordError')) }
    finally { setSubmitting(false) }
  }
  return <section className="account-screen"><header className="account-header"><h1>{t('changePassword')}</h1><p>{t('passwordRelogin')}</p></header>
    <ErrorBanner message={error} /><form className="account-section account-form" onSubmit={save}>
      <label>{t('currentPassword')}<input name="old_password" type="password" autoComplete="current-password" value={form.old_password} onChange={change} required /></label>
      <label>{t('auth25')}<input name="new_password" type="password" autoComplete="new-password" value={form.new_password} onChange={change} required /></label>
      {form.new_password && <div className="account-requirements"><strong>{t(['', 'accountPassword5', 'accountPassword5', 'accountPassword6', 'accountPassword7', 'accountPassword8'][strength])}</strong>{passwordRequirements.map(([key], index) => <span className={validation[key] ? 'account-valid' : ''} key={key}>{t(`accountPassword${index}`)}</span>)}</div>}
      <label>{t('auth31')}<input name="confirm_password" type="password" autoComplete="new-password" value={form.confirm_password} onChange={change} required /></label>
      {form.confirm_password && <p>{t(matches ? 'auth34' : 'auth35')}</p>}
      <button className="account-primary" disabled={submitting || !form.old_password || !isPasswordValid(validation) || !matches} type="submit">{t(submitting ? 'formSaving' : 'auth37')}</button>
    </form></section>
}
export default ChangePassword
