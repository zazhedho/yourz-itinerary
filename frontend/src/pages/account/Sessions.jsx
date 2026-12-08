import { Monitor, Smartphone, Trash2 } from 'lucide-react'
import { useEffect, useState } from 'react'
import ConfirmDialog from '../../components/common/ConfirmDialog'
import ErrorBanner from '../../components/common/ErrorBanner'
import { useConfirm } from '../../hooks/useConfirm'
import { useT } from '../../i18n/useT'
import { getResponseData } from '../../services/api'
import sessionService from '../../services/sessionService'

const Sessions = () => {
  const { t } = useT()
  const { confirm, dialogProps } = useConfirm()
  const [sessions, setSessions] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const load = async () => {
    setLoading(true)
    try { setSessions(getResponseData(await sessionService.getActiveSessions())?.sessions || []); setError('') }
    catch { setError(t('accountError')) }
    finally { setLoading(false) }
  }
  useEffect(() => {
    let active = true
    sessionService.getActiveSessions().then((response) => { if (active) setSessions(getResponseData(response)?.sessions || []) }).catch(() => { if (active) setError(t('accountError')) }).finally(() => { if (active) setLoading(false) })
    return () => { active = false }
  }, [t])
  const revoke = async (session) => {
    const others = !session
    if (!await confirm({ title: t(others ? 'revokeOthers' : 'revokeSession'), message: t(others ? 'revokeOthersConfirm' : 'revokeSessionConfirm'), confirmLabel: t('revoke'), cancelLabel: t('cancel'), danger: true })) return
    try {
      if (others) await sessionService.revokeOthers()
      else await sessionService.revoke(session.session_id)
      await load()
    }
    catch { setError(t('accountError')) }
  }
  const empty = !sessions.length && !loading
  return <section className="account-screen"><header className="account-header"><h1>{t('activeSessions')}</h1><p>{t('sessionsHelp')}</p></header>
    <ErrorBanner message={error} /><section className="account-section"><h2>{t('signedInDevices')}</h2>
      {loading && <output style={{ display: 'block', margin: '1em 0' }}>{t('loadingSessions')}</output>}
      {!loading && !empty && <div className="account-sessions">{sessions.map((session) => <article className={session.is_current_session ? 'account-session is-current' : 'account-session'} key={session.session_id}>
        {/iphone|android|mobile|ipad/i.test(session.device_info || '') ? <Smartphone aria-hidden="true" className="account-session-icon" size={22} /> : <Monitor aria-hidden="true" className="account-session-icon" size={22} />}
        <div className="account-session-body"><strong>{session.device_info || t('unknownDevice')}</strong> {session.is_current_session && <span className="account-session-badge">{t('currentSession')}</span>}{session.ip && <p>IP: {session.ip}</p>}</div>
        {!session.is_current_session && <button className="account-revoke" type="button" aria-label={`${t('revokeSession')}: ${session.device_info || t('unknownDevice')}`} onClick={() => revoke(session)}><Trash2 aria-hidden="true" size={18} /> {t('revoke')}</button>}
      </article>)}<button className="account-danger" disabled={sessions.length <= 1} type="button" onClick={() => revoke()}>{t('revokeOthers')}</button></div>}
      {empty && <p>{t('sessionsEmpty')}</p>}
    </section><ConfirmDialog {...dialogProps} /></section>
}
export default Sessions
