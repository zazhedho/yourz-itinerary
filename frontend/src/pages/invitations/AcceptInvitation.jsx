import { PENDING_INVITATION_TOKEN } from '../../utils/invitation'
import { useEffect, useRef, useState } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'

import AuthHeroHeader from '../../components/common/AuthHeroHeader'
import ConfirmDialog from '../../components/common/ConfirmDialog'
import ErrorBanner from '../../components/common/ErrorBanner'
import Loading from '../../components/common/Loading'
import RetryState from '../../components/common/RetryState'
import { useAuth } from '../../hooks/useAuth'
import { useConfirm } from '../../hooks/useConfirm'
import { useT } from '../../i18n/useT'
import { getErrorMessage, getResponseData } from '../../services/api'
import invitationService from '../../services/invitationService'

const terminalErrorKeys = { 404: 'inviteInvalid', 410: 'inviteExpiredHelp' }
const accountErrorKeys = { 401: 'inviteSessionExpired', 403: 'inviteEmailMismatch' }

const clearStoredInvitation = (token) => {
  if (sessionStorage.getItem(PENDING_INVITATION_TOKEN) === token) sessionStorage.removeItem(PENDING_INVITATION_TOKEN)
}

const InvitationDetails = ({ preview }) => {
  const { t } = useT()

  return (
    <div className="auth-card-header invitation-summary">
      <h2>{preview.trip_title}</h2>
      <p>{t('inviteFrom').replace('{name}', () => preview.inviter_name)}</p>
      <p>{t(preview.role)}</p>
      <p>{t('inviteFor').replace('{email}', () => preview.email_hint)}</p>
    </div>
  )
}

const InvitationContent = ({ token }) => {
  const { t } = useT()
  const { booting, isAuthenticated, logout } = useAuth()
  const { confirm, dialogProps } = useConfirm()
  const navigate = useNavigate()
  const [result, setResult] = useState(null)
  const [attempt, setAttempt] = useState(0)
  const [acceptError, setAcceptError] = useState(null)
  const [submitting, setSubmitting] = useState(false)
  const mounted = useRef(false)

  useEffect(() => {
    mounted.current = true
    return () => { mounted.current = false }
  }, [])

  useEffect(() => {
    if (!token) return

    let active = true
    invitationService.preview(token)
      .then((response) => {
        if (!active) return
        const preview = getResponseData(response)
        if (preview?.expired) clearStoredInvitation(token)
        setResult({ preview })
      })
      .catch((error) => {
        if (!active) return
        if (terminalErrorKeys[error?.response?.status]) clearStoredInvitation(token)
        setResult({ error })
      })
    return () => { active = false }
  }, [token, attempt])

  const retry = () => {
    setResult(null)
    setAttempt((current) => current + 1)
  }

  const accept = async () => {
    setSubmitting(true)
    setAcceptError(null)
    try {
      const { trip_id: tripId } = getResponseData(await invitationService.accept(token))
      clearStoredInvitation(token)
      if (mounted.current) navigate(`/trips/${tripId}`, { replace: true })
    } catch (error) {
      const status = error?.response?.status
      if (terminalErrorKeys[status]) clearStoredInvitation(token)
      const sessionExpired = !terminalErrorKeys[status] && !localStorage.getItem('token')
      setAcceptError({ error, status: sessionExpired ? 401 : status })
    } finally {
      setSubmitting(false)
    }
  }

  const saveToken = () => sessionStorage.setItem(PENDING_INVITATION_TOKEN, token)

  const signOut = async () => {
    if (acceptError?.status !== 401 && !await confirm({
      title: t('signOutConfirmTitle'),
      message: t('signOutConfirm'),
      confirmLabel: t('signOut'),
      cancelLabel: t('cancel'),
    })) return

    saveToken()
    setSubmitting(true)
    // AuthProvider clears the local session even when the logout request fails.
    await logout().catch(() => {})
    if (mounted.current) navigate('/login', { replace: true })
    setSubmitting(false)
  }

  const errorStatus = acceptError?.status ?? result?.error?.response?.status
  const terminalError = terminalErrorKeys[errorStatus]
  const preview = result?.preview

  if (!token) return <ErrorBanner message={t('inviteInvalid')} />
  if (terminalError) return <ErrorBanner message={t(terminalError)} />
  if (preview?.expired) return <ErrorBanner message={t('inviteExpiredHelp')} />
  if (booting || !result) return <Loading label={t('inviteLoading')} />
  if (result.error) return (
    <RetryState
      title={t('invitePreviewError')}
      message={getErrorMessage(result.error, t('connectionError'))}
      onRetry={retry}
      retryLabel={t('tryAgain')}
    />
  )
  if (!preview) return <ErrorBanner message={t('inviteInvalid')} />

  const unverified = errorStatus === 403 && getErrorMessage(acceptError?.error, '').toLowerCase().includes('verified')
  const accountError = isAuthenticated && (unverified ? 'inviteEmailUnverified' : accountErrorKeys[errorStatus])
  const message = accountError
    ? t(accountError).replace('{email}', () => preview.email_hint)
    : acceptError && getErrorMessage(acceptError.error, t('inviteAcceptError'))

  return (
    <>
      <InvitationDetails preview={preview} />
      <ErrorBanner message={message} />
      <div className="form-actions">
        {!isAuthenticated && <>
          <Link className="button-primary" onClick={saveToken} to="/login">{t('auth1')}</Link>
          <Link className="button-secondary" onClick={saveToken} to="/register">{t('auth13')}</Link>
        </>}
        {accountError && !unverified && (
          <button className="button-secondary" type="button" disabled={submitting} onClick={signOut}>
            {t(errorStatus === 401 ? 'auth1' : 'signOut')}
          </button>
        )}
        {isAuthenticated && !accountError && (
          <button className="button-primary" type="button" disabled={submitting} onClick={accept}>
            {t(submitting ? 'inviteAccepting' : 'inviteAccept')}
          </button>
        )}
      </div>
      <ConfirmDialog {...dialogProps} />
    </>
  )
}

const AcceptInvitation = () => {
  const { t } = useT()
  const [params] = useSearchParams()
  const token = params.get('token') || ''

  return (
    <main className="auth-screen-split">
      <section className="auth-hero">
        <AuthHeroHeader />
        <div className="auth-hero-body">
          <h1>{t('inviteAcceptTitle')}</h1>
        </div>
      </section>
      <div className="auth-form-wrapper">
        <section className="auth-card">
          <InvitationContent key={token} token={token} />
        </section>
      </div>
    </main>
  )
}

export default AcceptInvitation
