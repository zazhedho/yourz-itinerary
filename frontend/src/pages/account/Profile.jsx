import { useState } from 'react'
import { ChevronRight, KeyRound, LogOut, MonitorSmartphone } from 'lucide-react'
import { Link, useNavigate } from 'react-router-dom'
import ConfirmDialog from '../../components/common/ConfirmDialog'
import ErrorBanner from '../../components/common/ErrorBanner'
import LanguageSwitch from '../../components/common/LanguageSwitch'
import { useAuth } from '../../hooks/useAuth'
import { useConfirm } from '../../hooks/useConfirm'
import { useT } from '../../i18n/useT'
import accountService from '../../services/accountService'

const Profile = () => {
  const { user, logout, updateUser } = useAuth()
  const { t } = useT()
  const navigate = useNavigate()
  const { confirm, dialogProps } = useConfirm()
  const [name, setName] = useState(user?.name || '')
  const [phone, setPhone] = useState(user?.phone || '')
  const [error, setError] = useState('')
  const [saved, setSaved] = useState(false)
  const [submitting, setSubmitting] = useState(false)
  const save = async (event) => {
    event.preventDefault(); setSubmitting(true); setError(''); setSaved(false)
    try { await accountService.updateProfile({ name, phone }); updateUser({ name, phone }); setSaved(true) }
    catch { setError(t('accountError')) }
    finally { setSubmitting(false) }
  }
  const signOut = async () => { await logout(); navigate('/login', { replace: true }) }
  const askSignOut = async () => {
    if (await confirm({ title: t('signOutConfirmTitle'), message: t('signOutConfirm'), confirmLabel: t('signOut'), cancelLabel: t('cancel') })) await signOut()
  }
  const remove = async () => {
    if (!await confirm({ title: t('deleteAccount'), message: t('deleteAccountConfirm'), confirmLabel: t('deleteAccount'), cancelLabel: t('cancel'), danger: true })) return
    try { await accountService.deleteAccount(); await signOut() } catch { setError(t('accountError')) }
  }
  return <section className="account-screen">
    <header className="account-header"><h1>{t('profileTitle')}</h1><p>{user?.email}</p></header>
    <ErrorBanner message={error} />
    <form className="account-section account-form" onSubmit={save}>
      <h2>{t('personalInfo')}</h2>
      <label>{t('accountName')}<input value={name} onChange={(event) => { setName(event.target.value); setSaved(false) }} required /></label>
      <label>{t('accountPhone')}<input value={phone} onChange={(event) => { setPhone(event.target.value); setSaved(false) }} /></label>
      <label>{t('accountEmail')}<input value={user?.email || ''} disabled /></label>
      <button className="account-primary" disabled={submitting || (name === user?.name && phone === (user?.phone || ''))} type="submit">{t(submitting ? 'formSaving' : 'saveChanges')}</button>
      <output style={{ display: 'block' }}>{saved && t('saved')}</output>
    </form>
    <section className="account-section account-language"><h2>{t('language')}</h2><LanguageSwitch /></section>
    <section className="account-section"><h2>{t('securityAccess')}</h2><div className="account-links">
      <Link to="/account/password"><KeyRound aria-hidden="true" size={20} /><span className="account-link-text"><strong>{t('changePassword')}</strong><span>{t('passwordHelp')}</span></span><ChevronRight aria-hidden="true" size={20} /></Link>
      <Link to="/account/sessions"><MonitorSmartphone aria-hidden="true" size={20} /><span className="account-link-text"><strong>{t('activeSessions')}</strong><span>{t('sessionsHelp')}</span></span><ChevronRight aria-hidden="true" size={20} /></Link>
      <button onClick={askSignOut} type="button"><LogOut aria-hidden="true" size={20} /><span className="account-link-text"><strong>{t('signOut')}</strong><span>{t('signOutHelp')}</span></span><ChevronRight aria-hidden="true" size={20} /></button>
    </div></section>
    <section className="account-section"><h2>{t('dangerZone')}</h2><button className="account-danger" onClick={remove} type="button">{t('deleteAccount')}</button><p>{t('deleteAccountHelp')}</p></section>
    <ConfirmDialog {...dialogProps} />
  </section>
}
export default Profile
