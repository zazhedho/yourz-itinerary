import { useRef, useState } from 'react'
import { ArrowLeft } from 'lucide-react'
import { useLocation, useNavigate, useParams } from 'react-router-dom'

import ConfirmDialog from '../../components/common/ConfirmDialog'
import useDirtyGuard from '../../hooks/useDirtyGuard'
import { useT } from '../../i18n/useT'
import AccessDenied from '../../components/common/AccessDenied'
import ErrorBanner from '../../components/common/ErrorBanner'
import Loading from '../../components/common/Loading'
import useTripAccess from '../../hooks/useTripAccess'
import itineraryDayService from '../../services/itineraryDayService'
import { getErrorMessage } from '../../services/api'
import { buildItineraryDayPayload } from '../../utils/payloads'

const ItineraryDayForm = () => {
  const { t } = useT()
  const saved = useRef(false)
  const { tripId, dayId } = useParams()
  const navigate = useNavigate()
  const location = useLocation()
  const existingDay = location.state?.day
  const accessTripId = tripId || existingDay?.trip_id || location.state?.tripId
  const { allowed, loading } = useTripAccess(accessTripId, 'edit')
  const nextDayNumber = location.state?.nextDayNumber || 1
  const nextDate = location.state?.nextDate || ''
  const [error, setError] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [form, setForm] = useState({
    day_number: existingDay?.day_number || nextDayNumber,
    title: existingDay?.title || '',
    date: existingDay?.date || (existingDay ? '' : nextDate),
  })

  const [initial] = useState(form)
  const dialogProps = useDirtyGuard(JSON.stringify(form) !== JSON.stringify(initial), saved)
  const backTo = accessTripId ? `/trips/${accessTripId}` : '/trips'

  const handleChange = (event) => {
    const value = event.target.name === 'day_number' ? Number(event.target.value) : event.target.value
    setForm((current) => ({ ...current, [event.target.name]: value }))
  }

  const handleSubmit = async (event) => {
    event.preventDefault()
    setSubmitting(true)
    setError('')
    try {
      const payload = buildItineraryDayPayload(form)
      if (dayId) {
        await itineraryDayService.update(dayId, payload)

      } else {
        await itineraryDayService.create(tripId, payload)

      }
      saved.current = true
      navigate(backTo)
    } catch (err) {
      setError(getErrorMessage(err, t('daySaveError')))
    } finally {
      setSubmitting(false)
    }
  }

  if (!accessTripId) return <AccessDenied title={t('accessDenied')} backLabel={t('formBack')} message={t('dayAccess')} />
  if (loading) return <Loading label={t('formChecking')} />
  if (!allowed) return <AccessDenied title={t('accessDenied')} backLabel={t('formBack')} backTo={`/trips/${accessTripId}`} message={t('dayDenied')} />

  return (
    <section className="screen-stack">
      <div className="form-heading"><button className="form-back" type="button" onClick={() => navigate(backTo)} aria-label={t('formBack')}><ArrowLeft aria-hidden="true" /></button><h1>{t(dayId ? 'dayEdit' : 'dayNew')}</h1></div>
      <form className="form-card" onSubmit={handleSubmit}>
        <ErrorBanner message={error} />
        <label>
          {t('dayNumber')}
          <input min="1" name="day_number" type="number" value={form.day_number} disabled className="disabled-input" />
        </label>
        <label>
          {t('dayTitle')}
          <input name="title" value={form.title} onChange={handleChange} placeholder={t('dayTitleHint')} />
        </label>
        <label>
          {t('dayDate')}
          <input name="date" type="date" value={form.date} onChange={handleChange} />
        </label>
        <div className="form-actions"><button className="button-secondary" type="button" onClick={() => navigate(backTo)}>{t('formCancel')}</button><button className="button-primary" disabled={submitting} type="submit">{t(submitting ? 'formSaving' : 'daySave')}</button></div>
      </form>
      <ConfirmDialog {...dialogProps} />
    </section>
  )
}

export default ItineraryDayForm
