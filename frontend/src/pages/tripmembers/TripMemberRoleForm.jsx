import { ArrowLeft } from 'lucide-react'
import { useState } from 'react'
import { useLocation, useNavigate, useParams } from 'react-router-dom'

import { useT } from '../../i18n/useT'
import AccessDenied from '../../components/common/AccessDenied'
import ErrorBanner from '../../components/common/ErrorBanner'
import Loading from '../../components/common/Loading'
import useTripAccess from '../../hooks/useTripAccess'
import { getErrorMessage } from '../../services/api'
import tripMemberService from '../../services/tripMemberService'

const TripMemberRoleForm = () => {
  const { t } = useT()
  const { tripId, memberId } = useParams()
  const navigate = useNavigate()
  const location = useLocation()
  const member = location.state?.member
  const { allowed, loading } = useTripAccess(tripId, 'manageMembers')
  const [role, setRole] = useState(member?.role === 'editor' ? 'editor' : 'viewer')
  const [error, setError] = useState('')
  const [submitting, setSubmitting] = useState(false)

  const handleSubmit = async (event) => {
    event.preventDefault()
    if (member?.role === 'owner') {
      setError(t('memberOwnerError'))
      return
    }
    setSubmitting(true)
    setError('')
    try {
      await tripMemberService.updateRole(tripId, memberId, { role })
      navigate(`/trips/${tripId}`)
    } catch (err) {
      setError(getErrorMessage(err, t('memberRoleError')))
    } finally {
      setSubmitting(false)
    }
  }

  if (loading) return <Loading label={t('memberChecking')} />
  if (!allowed) return <AccessDenied title={t('accessDenied')} backLabel={t('formBack')} backTo={`/trips/${tripId}`} message={t('memberRoleDenied')} />

  return (
    <section className="screen-stack">
      <div className="form-heading"><button className="form-back" type="button" onClick={() => navigate(`/trips/${tripId}`)} aria-label={t('formBack')}><ArrowLeft aria-hidden="true" /></button><h1>{t('memberRoleEdit')}</h1></div>
      <form className="form-card" onSubmit={handleSubmit}>
        <ErrorBanner message={error} />
        {member?.role === 'owner' && <div className="field-note">{t('memberOwnerNote')}</div>}
        <label>
          {t('memberRole')}
          <select value={role} onChange={(event) => setRole(event.target.value)} disabled={member?.role === 'owner'}>
            <option value="viewer">{t('viewer')}</option>
            <option value="editor">{t('editor')}</option>
          </select>
        </label>
        <div className="role-help">
          <span>{t('memberViewerHelp')}</span>
          <span>{t('memberEditorHelp')}</span>
        </div>
        <div className="form-actions"><button className="button-secondary" type="button" onClick={() => navigate(`/trips/${tripId}`)}>{t('formCancel')}</button><button className="button-primary" disabled={submitting || member?.role === 'owner'} type="submit">
          {t(submitting ? 'formSaving' : 'memberRoleSave')}
        </button></div>
      </form>
    </section>
  )
}

export default TripMemberRoleForm
