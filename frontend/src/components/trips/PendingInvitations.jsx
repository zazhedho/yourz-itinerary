import { useEffect, useState } from 'react'

import ErrorBanner from '../common/ErrorBanner'
import Loading from '../common/Loading'
import RetryState from '../common/RetryState'
import { useT } from '../../i18n/useT'
import { getErrorMessage, getResponseData } from '../../services/api'
import invitationService from '../../services/invitationService'

const actionErrorKeys = {
  403: 'inviteDenied',
  404: 'inviteInvalid',
  429: 'inviteCooldown',
  502: 'inviteMailFailed',
  503: 'inviteMailUnavailable',
}

const InvitationRow = ({ invitation, busy, onResend, onRevoke }) => {
  const { t, locale } = useT()
  const [now, setNow] = useState(Date.now)
  const expiry = new Date(invitation.expires_at)
  const expiryTime = expiry.getTime()
  const expiresLabel = expiry.toLocaleString(locale, { dateStyle: 'medium', timeStyle: 'short' })

  useEffect(() => {
    const remaining = expiryTime - now
    if (Number.isNaN(remaining) || remaining < 0) return
    const timer = setTimeout(() => setNow(Date.now()), remaining + 1)
    return () => clearTimeout(timer)
  }, [expiryTime, now])

  return (
    <li className="trip-member">
      <span>
        <strong>{invitation.email}</strong>
        <small>{t(invitation.role)}</small>
        <time dateTime={invitation.expires_at}>{t('inviteExpires').replace('{date}', expiresLabel)}</time>
      </span>
      {expiryTime < now && <span className="stamp">{t('inviteExpired')}</span>}
      <span className="trip-member-actions">
        <button className="chip-action" type="button" disabled={busy} onClick={() => onResend(invitation)}>{t('inviteResend')}</button>
        <button className="chip-action chip-action--danger" type="button" disabled={busy} onClick={() => onRevoke(invitation)}>{t('inviteRevoke')}</button>
      </span>
    </li>
  )
}

const PendingInvitations = ({ tripId, confirm }) => {
  const { t } = useT()
  const [result, setResult] = useState(null)
  const [attempt, setAttempt] = useState(0)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [resentEmail, setResentEmail] = useState('')

  useEffect(() => {
    let active = true
    invitationService.list(tripId)
      .then((response) => {
        if (active) setResult({ invitations: getResponseData(response) ?? [] })
      })
      .catch((err) => {
        if (active) setResult({ error: err })
      })
    return () => { active = false }
  }, [tripId, attempt])

  const retry = () => {
    setResult(null)
    setAttempt((current) => current + 1)
  }

  const runAction = async (action) => {
    setBusy(true)
    setError('')
    setResentEmail('')
    try {
      await action()
    } catch (err) {
      const status = err?.response?.status
      const key = actionErrorKeys[status]
      setError(key ? t(key) : getErrorMessage(err, t('actionFailed')))
      // A failed resend can rotate the link, and a missing invitation may have been removed elsewhere.
      if (status === 502 || status === 404) retry()
    } finally {
      setBusy(false)
    }
  }

  const resend = (invitation) => runAction(async () => {
    const updated = getResponseData(await invitationService.resend(tripId, invitation.id))
    setResult((current) => ({
      invitations: current.invitations.map((item) => item.id === invitation.id ? updated : item),
    }))
    setResentEmail(invitation.email)
  })

  const revoke = async (invitation) => {
    if (!await confirm({
      title: t('inviteRevoke'),
      message: t('inviteRevokeConfirm').replace('{email}', () => invitation.email),
      confirmLabel: t('inviteRevoke'),
      cancelLabel: t('cancel'),
      danger: true,
    })) return

    await runAction(async () => {
      await invitationService.revoke(tripId, invitation.id)
      setResult((current) => ({ invitations: current.invitations.filter((item) => item.id !== invitation.id) }))
    })
  }

  return (
    <section className="trip-members pending-invitations" aria-labelledby="pending-invitations-title">
      <h2 id="pending-invitations-title">{t('pendingInvitations')}</h2>
      <ErrorBanner message={error} />
      {resentEmail && <output>{t('inviteResent').replace('{email}', () => resentEmail)}</output>}
      {!result && <Loading label={t('inviteLoading')} />}
      {result?.error && <RetryState
        title={t('inviteListError')}
        message={getErrorMessage(result.error, t('connectionError'))}
        onRetry={retry}
        retryLabel={t('tryAgain')}
      />}
      {result?.invitations?.length === 0 && <p>{t('noPendingInvitations')}</p>}
      {result?.invitations?.length > 0 && (
        <ul>
          {result.invitations.map((invitation) => (
            <InvitationRow key={invitation.id} invitation={invitation} busy={busy} onResend={resend} onRevoke={revoke} />
          ))}
        </ul>
      )}
    </section>
  )
}

export default PendingInvitations
