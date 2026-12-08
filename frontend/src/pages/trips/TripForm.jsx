import { useMemo, useRef, useState } from 'react'
import { ArrowLeft, Calendar } from 'lucide-react'
import { useNavigate, useParams } from 'react-router-dom'

import ConfirmDialog from '../../components/common/ConfirmDialog'
import useDirtyGuard from '../../hooks/useDirtyGuard'
import { useT } from '../../i18n/useT'
import AccessDenied from '../../components/common/AccessDenied'
import ErrorBanner from '../../components/common/ErrorBanner'
import Loading from '../../components/common/Loading'
import useTripAccess from '../../hooks/useTripAccess'
import tripService from '../../services/tripService'
import { getErrorMessage } from '../../services/api'
import { buildTripPayload } from '../../utils/payloads'

const TripForm = () => {
  const { t } = useT()
  const saved = useRef(false)
  const { tripId } = useParams()
  const navigate = useNavigate()
  const { allowed, loading, trip } = useTripAccess(tripId, 'edit')
  const [error, setError] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [draft, setDraft] = useState({})
  const baseForm = useMemo(() => ({
    title: '',
    destination: '',
    start_date: '',
    end_date: '',
    timezone: 'Asia/Jakarta',
    currency_code: 'IDR',
    ...(tripId && trip ? {
      title: trip.title || '',
      destination: trip.destination || '',
      start_date: trip.start_date || '',
      end_date: trip.end_date || '',
      timezone: trip.timezone || 'Asia/Jakarta',
      currency_code: trip.currency_code || 'IDR',
    } : {}),
  }), [tripId, trip])
  const form = { ...baseForm, ...draft }
  const dialogProps = useDirtyGuard(JSON.stringify(form) !== JSON.stringify(baseForm), saved)
  const backTo = tripId ? `/trips/${tripId}` : '/trips'

  const handleChange = (event) => {
    const { name, value } = event.target
    setDraft((current) => {
      const next = { ...form, ...current }
      if (name === 'start_date' && next.end_date && value && next.end_date < value) {
        return { ...current, start_date: value, end_date: value }
      }
      return { ...current, [name]: value }
    })
  }

  const handleSubmit = async (event) => {
    event.preventDefault()
    if (form.start_date && form.end_date && form.end_date < form.start_date) {
      setError(t('tripDateError'))
      return
    }
    setSubmitting(true)
    setError('')
    try {
      const payload = buildTripPayload(form)
      const response = tripId ? await tripService.update(tripId, payload) : await tripService.create(payload)
      const id = response?.data?.data?.id || tripId
      saved.current = true
      navigate(`/trips/${id}`)
    } catch (err) {
      setError(getErrorMessage(err, t('tripSaveError')))
    } finally {
      setSubmitting(false)
    }
  }

  if (tripId && loading) return <Loading label={t('formChecking')} />
  if (tripId && !allowed) return <AccessDenied title={t('accessDenied')} backLabel={t('formBack')} backTo={`/trips/${tripId}`} message={t('tripDenied')} />

  return (
    <section className="screen-stack">
      <div className="form-heading">
        <button className="form-back" type="button" onClick={() => navigate(backTo)} aria-label={t(tripId ? 'formBack' : 'formBackTrips')}><ArrowLeft aria-hidden="true" /></button>
        <h1>{t(tripId ? 'tripEdit' : 'tripNew')}</h1>
      </div>
      <form className="form-card" onSubmit={handleSubmit}>
        <ErrorBanner message={error} />
        <label>
          {t('tripTitle')}
          <input name="title" value={form.title} onChange={handleChange} placeholder={t('tripTitleHint')} required />
        </label>
        <label>
          {t('tripDestination')}
          <input name="destination" value={form.destination} onChange={handleChange} placeholder={t('tripDestinationHint')} />
        </label>
        <div className="date-range-row">
          <label>
            {t('formStart')}
            <div className="date-input-wrapper">
              <Calendar className="date-input-icon" size={16} />
              {!form.start_date && <span className="date-placeholder">{t('datePlaceholder')}</span>}
              <input 
                name="start_date" 
                type="date"
                className={!form.start_date ? 'empty-date' : ''}
                value={form.start_date} 
                onChange={handleChange} 
              />
            </div>
          </label>
          <span className="date-separator">-</span>
          <label>
            {t('formEnd')}
            <div className="date-input-wrapper">
              <Calendar className="date-input-icon" size={16} />
              {!form.end_date && <span className="date-placeholder">{t('datePlaceholder')}</span>}
              <input
                min={form.start_date || undefined}
                name="end_date"
                type="date"
                className={!form.end_date ? 'empty-date' : ''}
                value={form.end_date}
                onChange={handleChange}
              />
            </div>
          </label>
        </div>
        <div className="form-actions"><button className="button-secondary" type="button" onClick={() => navigate(backTo)}>{t('formCancel')}</button><button className="button-primary" disabled={submitting} type="submit">{t(submitting ? 'formSaving' : 'tripSave')}</button></div>
      </form>
      <ConfirmDialog {...dialogProps} />
    </section>
  )
}

export default TripForm
