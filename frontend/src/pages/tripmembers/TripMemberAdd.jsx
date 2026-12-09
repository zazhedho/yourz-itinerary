import { ArrowLeft } from 'lucide-react'
import { useState } from 'react'
import { Link, useParams } from 'react-router-dom'

import { useT } from '../../i18n/useT'
import AccessDenied from '../../components/common/AccessDenied'
import ErrorBanner from '../../components/common/ErrorBanner'
import Loading from '../../components/common/Loading'
import useTripAccess from '../../hooks/useTripAccess'
import { getErrorMessage, getResponseData } from '../../services/api'
import invitationService from '../../services/invitationService'
import { buildTripMemberPayload } from '../../utils/payloads'

const inviteErrorKeys = {
  403: 'inviteDenied',
  404: 'tripNotFound',
  409: 'memberDuplicate',
  429: 'inviteRateLimited',
  502: 'inviteMailFailed',
  503: 'inviteMailUnavailable',
}

const TripMemberAdd = () => {
  const { t } = useT()
  const { tripId } = useParams()
  const tripPath = `/trips/${tripId}`
  const { allowed, loading } = useTripAccess(tripId, 'manageMembers')
  const [error, setError] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [sentEmail, setSentEmail] = useState('')
  const [form, setForm] = useState({ email: '', role: 'viewer' })

  const handleSubmit = async (event) => {
    event.preventDefault()
    setSubmitting(true)
    setError('')
    try {
      const payload = buildTripMemberPayload(form)
      const response = await invitationService.create(tripId, payload)
      setSentEmail(getResponseData(response)?.email ?? payload.email)
    } catch (err) {
      const errorKey = inviteErrorKeys[err?.response?.status]
      setError(errorKey ? t(errorKey) : getErrorMessage(err, t('inviteSendError')))
    } finally {
      setSubmitting(false)
    }
  }

  if (loading) return <Loading label={t('memberChecking')} />
  if (!allowed) return <AccessDenied title={t('accessDenied')} backLabel={t('formBack')} backTo={tripPath} message={t('inviteDenied')} />

  return (
    <section className="screen-stack">
      <div className="form-heading">
        {!sentEmail && <Link className="form-back" to={tripPath} aria-label={t('formBack')}><ArrowLeft aria-hidden="true" /></Link>}
        <h1>{t(sentEmail ? 'inviteSent' : 'inviteByEmail')}</h1>
      </div>
      {sentEmail ? (
        <div className="form-card">
          <output className="invite-sent">{t('inviteSentTo').replace('{email}', () => sentEmail)}</output>
          <div className="form-actions">
            <Link className="button-secondary" to={tripPath}>{t('formBack')}</Link>
          </div>
        </div>
      ) : <form className="form-card" onSubmit={handleSubmit}>
        <ErrorBanner message={error} />
        <label>
          {t('inviteEmail')}
          <input
            type="email"
            autoComplete="email"
            maxLength={255}
            value={form.email}
            onChange={(event) => setForm((current) => ({ ...current, email: event.target.value }))}
            placeholder={t('memberEmailHint')}
            required
          />
        </label>
        <label>
          {t('memberRole')}
          <select value={form.role} onChange={(event) => setForm((current) => ({ ...current, role: event.target.value }))}>
            <option value="viewer">{t('viewer')}</option>
            <option value="editor">{t('editor')}</option>
          </select>
        </label>
        <div className="role-help">
          <span>{t('memberViewerHelp')}</span>
          <span>{t('memberEditorHelp')}</span>
        </div>
        <div className="form-actions">
          <Link className="button-secondary" to={tripPath}>{t('formCancel')}</Link>
          <button className="button-primary" disabled={submitting} type="submit">
            {t(submitting ? 'inviteSending' : 'inviteSend')}
          </button>
        </div>
      </form>}
    </section>
  )
}

export default TripMemberAdd
