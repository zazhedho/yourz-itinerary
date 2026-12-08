import { ArrowLeft } from 'lucide-react'
import { useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'

import { useT } from '../../i18n/useT'
import AccessDenied from '../../components/common/AccessDenied'
import ErrorBanner from '../../components/common/ErrorBanner'
import Loading from '../../components/common/Loading'
import useTripAccess from '../../hooks/useTripAccess'
import { getErrorMessage } from '../../services/api'
import tripMemberService from '../../services/tripMemberService'
import { buildTripMemberPayload } from '../../utils/payloads'

const getAddMemberError = (error, t) => {
  const message = getErrorMessage(error, t('memberAddError'))
  const normalized = message.toLowerCase()
  if (normalized.includes('user') && normalized.includes('not found')) return t('memberNotFound')
  if (normalized.includes('duplicate') || normalized.includes('already')) return t('memberDuplicate')
  if (normalized.includes('role')) return t('memberInvalidRole')
  return message
}

const TripMemberAdd = () => {
  const { t } = useT()
  const { tripId } = useParams()
  const navigate = useNavigate()
  const { allowed, loading } = useTripAccess(tripId, 'manageMembers')
  const [error, setError] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [form, setForm] = useState({ email: '', role: 'viewer' })

  const handleSubmit = async (event) => {
    event.preventDefault()
    setSubmitting(true)
    setError('')
    try {
      const payload = buildTripMemberPayload(form)
      await tripMemberService.addMember(tripId, payload)
      navigate(`/trips/${tripId}`)
    } catch (err) {
      setError(getAddMemberError(err, t))
    } finally {
      setSubmitting(false)
    }
  }

  if (loading) return <Loading label={t('memberChecking')} />
  if (!allowed) return <AccessDenied title={t('accessDenied')} backLabel={t('formBack')} backTo={`/trips/${tripId}`} message={t('memberAddDenied')} />

  return (
    <section className="screen-stack">
      <div className="form-heading"><button className="form-back" type="button" onClick={() => navigate(`/trips/${tripId}`)} aria-label={t('formBack')}><ArrowLeft aria-hidden="true" /></button><h1>{t('memberAdd')}</h1></div>
      <form className="form-card" onSubmit={handleSubmit}>
        <ErrorBanner message={error} />
        <label>
          {t('memberEmail')}
          <input
            type="email"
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
        <div className="form-actions"><button className="button-secondary" type="button" onClick={() => navigate(`/trips/${tripId}`)}>{t('formCancel')}</button><button className="button-primary" disabled={submitting} type="submit">
          {t(submitting ? 'memberAdding' : 'memberAddSave')}
        </button></div>
      </form>
    </section>
  )
}

export default TripMemberAdd
