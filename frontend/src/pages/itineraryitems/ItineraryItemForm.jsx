import { useLoadScript } from '@react-google-maps/api'
import { ArrowLeft, MapPin } from 'lucide-react'
import { lazy, Suspense, useRef, useState } from 'react'
import { useLocation, useNavigate, useParams } from 'react-router-dom'

import ConfirmDialog from '../../components/common/ConfirmDialog'
import useDirtyGuard from '../../hooks/useDirtyGuard'
import AccessDenied from '../../components/common/AccessDenied'
import ErrorBanner from '../../components/common/ErrorBanner'
import Loading from '../../components/common/Loading'
import GooglePlaceAutocomplete from '../../components/maps/GooglePlaceAutocomplete'
import useTripAccess from '../../hooks/useTripAccess'
import { useT } from '../../i18n/useT'
import { getErrorMessage } from '../../services/api'
import itineraryItemService from '../../services/itineraryItemService'
import { placeToItineraryLocation } from '../../utils/googlePlaces'
import { buildItineraryItemPayload, normalizeClockTime } from '../../utils/payloads'
import { getGoogleMapsApiKey } from '../../utils/runtimeConfig'

const CoordinatePicker = lazy(() => import('../../components/maps/CoordinatePicker'))

const libraries = ['places']

const ItineraryItemForm = () => {
  const { t } = useT()
  const saved = useRef(false)
  const { dayId, itemId } = useParams()
  const navigate = useNavigate()
  const location = useLocation()
  const existingItem = location.state?.item
  const accessTripId = location.state?.tripId || existingItem?.trip_id
  const { allowed, loading: accessLoading } = useTripAccess(accessTripId, 'edit')
  const [error, setError] = useState('')
  const [timeError, setTimeError] = useState(false)
  const [submitting, setSubmitting] = useState(false)
  const [form, setForm] = useState({
    title: existingItem?.title || '',
    description: existingItem?.description || '',
    location_name: existingItem?.location_name || '',
    latitude: existingItem?.latitude ?? '',
    longitude: existingItem?.longitude ?? '',
    start_time: normalizeClockTime(existingItem?.start_time || ''),
    end_time: normalizeClockTime(existingItem?.end_time || ''),
    cost_estimate: existingItem?.cost_estimate || 0,
  })

  const [initial] = useState(form)
  const dialogProps = useDirtyGuard(JSON.stringify(form) !== JSON.stringify(initial), saved)
  const backTo = accessTripId ? `/trips/${accessTripId}` : '/trips'

  const handleChange = (event) => {
    setTimeError(false)
    setForm((current) => ({ ...current, [event.target.name]: event.target.value }))
  }

  const { isLoaded, loadError } = useLoadScript({
    googleMapsApiKey: getGoogleMapsApiKey(),
    libraries,
  })

  const handlePlaceSelect = (place) => {
    setForm((current) => ({
      ...current,
      ...placeToItineraryLocation(place),
    }))
  }

  const handleCoordinatePick = ({ latitude, longitude }) => {
    setForm((current) => ({
      ...current,
      latitude: String(latitude),
      longitude: String(longitude),
    }))
  }

  const handleSubmit = async (event) => {
    event.preventDefault()
    if (form.start_time && form.end_time && form.end_time < form.start_time) {
      setTimeError(true)
      return
    }
    setSubmitting(true)
    setError('')
    try {
      const payload = buildItineraryItemPayload(form)
      if (itemId) await itineraryItemService.update(itemId, payload)
      else await itineraryItemService.create(dayId, payload)
      saved.current = true
      navigate(backTo)
    } catch (err) {
      setError(getErrorMessage(err, t('itemFormError')))
    } finally {
      setSubmitting(false)
    }
  }

  if (!accessTripId) return <AccessDenied title={t('accessDenied')} backLabel={t('formBack')} message={t('itemFormAccess')} />
  if (accessLoading) return <Loading label={t('itemFormChecking')} />
  if (!allowed) return <AccessDenied title={t('accessDenied')} backLabel={t('formBack')} backTo={`/trips/${accessTripId}`} message={t('itemFormDenied')} />

  return (
    <section className="screen-stack">
      <div className="form-heading"><button className="form-back" type="button" onClick={() => navigate(backTo)} aria-label={t('itemFormBack')}><ArrowLeft aria-hidden="true" /></button><h1>{t(itemId ? 'itemFormEdit' : 'itemFormNew')}</h1></div>
      <form className="form-card" onSubmit={handleSubmit}>
        <ErrorBanner message={error} />
        <label>
          {t('itemFormTitle')}
          <input name="title" value={form.title} onChange={handleChange} placeholder={t('itemFormTitleHint')} required />
        </label>
        <label>
          {t('itemFormLocation')}
          {loadError ? <span className="field-note error">{t('itemFormMapsError')}</span> : null}
          <GooglePlaceAutocomplete
            isLoaded={isLoaded}
            name="location_name"
            placeholder={t(loadError ? 'itemFormLocationManual' : 'itemFormLocationSearch')}
            value={form.location_name}
            onChange={handleChange}
            onPlaceSelect={handlePlaceSelect}
            disabled={!isLoaded && !loadError}
          />
        </label>
        <details className="coordinates-disclosure">
          <summary>{t('itemFormCoordinates')}</summary>
          <div className="form-grid">
            <label>{t('itemFormLatitude')}<input name="latitude" type="number" step="0.0000001" value={form.latitude} onChange={handleChange} /></label>
            <label>{t('itemFormLongitude')}<input name="longitude" type="number" step="0.0000001" value={form.longitude} onChange={handleChange} /></label>
          </div>
        </details>
        <div className="map-field">
          <div className="map-field-header">
            <span>
              <MapPin size={17} />
              {t('itemFormPin')}
            </span>
            <small>{t('itemFormPinHint')}</small>
          </div>
          <Suspense fallback={<Loading label={t('loadingMap')} />}>
            {isLoaded ? (
              <CoordinatePicker latitude={form.latitude} longitude={form.longitude} onPick={handleCoordinatePick} />
            ) : loadError ? (
              <div className="map-placeholder">{t('itemFormMapUnavailable')}</div>
            ) : (
              <div className="map-placeholder">{t('itemFormMapWaiting')}</div>
            )}
          </Suspense>
        </div>
        <div className="form-grid">
          <label>
            {t('itemFormStart')}
            <input name="start_time" type="time" value={form.start_time} onChange={handleChange} />
          </label>
          <label>
            {t('itemFormEnd')}
            <input name="end_time" type="time" aria-invalid={timeError} aria-describedby={timeError ? "end-time-error" : undefined} value={form.end_time} onChange={handleChange} />
          </label>
        </div>
        {timeError && <p id="end-time-error" className="item-form-error" role="alert">{t('itemFormTimeError')}</p>}
        <label>
          {t('itemFormCost')}
          <input name="cost_estimate" min="0" type="number" value={form.cost_estimate} onChange={handleChange} placeholder={t('itemFormCostHint')} />
        </label>
        <label>
          {t('itemFormNotes')}
          <textarea name="description" value={form.description} onChange={handleChange} placeholder={t('itemFormNotesHint')} rows="3" />
        </label>
        <div className="form-actions"><button className="button-secondary" type="button" onClick={() => navigate(backTo)}>{t('formCancel')}</button><button className="button-primary" disabled={submitting} type="submit">{t(submitting ? 'itemFormSaving' : 'itemFormSave')}</button></div>
      </form>
      <ConfirmDialog {...dialogProps} />
    </section>
  )
}

export default ItineraryItemForm
