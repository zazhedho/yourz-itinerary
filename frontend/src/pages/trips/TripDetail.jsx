import { ArrowLeft, LogOut, Pencil, Settings, Trash2, X } from 'lucide-react'
import { useCallback, useEffect, useRef, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import ConfirmDialog from '../../components/common/ConfirmDialog'
import DayTimeline from '../../components/itinerary/DayTimeline'
import ErrorBanner from '../../components/common/ErrorBanner'
import PageSkeleton from '../../components/common/PageSkeleton'
import RetryState from '../../components/common/RetryState'
import TripMapOverview from '../../components/maps/TripMapOverview'
import { useConfirm } from '../../hooks/useConfirm'
import { useAuth } from '../../hooks/useAuth'
import { useT } from '../../i18n/useT'
import itineraryDayService from '../../services/itineraryDayService'
import itineraryItemService from '../../services/itineraryItemService'
import tripMemberService from '../../services/tripMemberService'
import tripService from '../../services/tripService'
import weatherService from '../../services/weatherService'
import { getResponseData } from '../../services/api'
import { formatDate, formatDateRange, formatMoney, formatTime } from '../../utils/formatters'
import { getTripAccess } from '../../utils/tripAccess'
import { countdown, nextActivity, tripStatus } from '../../utils/tripSchedule'

const TripDetail = () => {
  const { tripId } = useParams()
  const navigate = useNavigate()
  const { confirm, dialogProps } = useConfirm()
  const { user } = useAuth()
  const { t, locale } = useT()
  const [trip, setTrip] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [showMembers, setShowMembers] = useState(false)
  const [showSettings, setShowSettings] = useState(false)
  const [weatherByDay, setWeatherByDay] = useState({})
  const weatherRequested = useRef(new Set())
  const loadTrip = useCallback(async () => {
    setLoading(true)
    try { setTrip(getResponseData(await tripService.getById(tripId))); setError('') }
    catch { setError(t('tripLoadError')) }
    finally { setLoading(false) }
  }, [tripId, t])
  useEffect(() => {
    let active = true
    tripService.getById(tripId).then((response) => { if (active) setTrip(getResponseData(response)) }).catch(() => { if (active) setError(t('tripLoadError')) }).finally(() => { if (active) setLoading(false) })
    return () => { active = false }
  }, [tripId, t])
  const requestWeather = useCallback((day, retry = false) => {
    if (!(day.items || []).some((item) => item.latitude != null && item.longitude != null)) return
    if (!retry && weatherRequested.current.has(day.id)) return
    weatherRequested.current.add(day.id)
    setWeatherByDay((current) => ({ ...current, [day.id]: { loading: true } }))
    weatherService.getByDay(day.id).then((response) => setWeatherByDay((current) => ({ ...current, [day.id]: { data: getResponseData(response) } }))).catch(() => setWeatherByDay((current) => ({ ...current, [day.id]: { error: true } })))
  }, [])
  useEffect(() => {
    const next = trip && tripStatus(trip) !== 'past' ? nextActivity(trip.days || []) : null
    if (next) requestWeather(next.day)
  }, [trip, requestWeather])
  if (loading) return <PageSkeleton label={t('loadingTrip')} rows={4} />
  if (!trip) return <RetryState message={error || t('tripNotFound')} onRetry={loadTrip} title={t('dataNotLoaded')} retryLabel={t('tryAgain')} />
  const days = trip.days || []
  const members = trip.members || []
  const access = getTripAccess(trip, user)
  const itemCount = days.reduce((total, day) => total + (day.items || []).length, 0)
  const cost = trip.total_cost_estimate ?? days.reduce((total, day) => total + (day.items || []).reduce((sum, item) => sum + Number(item.cost_estimate || 0), 0), 0)
  const status = tripStatus(trip)
  const next = status === 'past' ? null : nextActivity(days)
  const stripLabel = next && countdown(next.day.date) !== 0 ? (next.day.title || formatDate(next.day.date, locale)) : t(status === 'upcoming' ? 'upcoming' : status === 'past' ? 'past' : next ? 'today' : 'itinerary')
  const nextWeather = next && weatherByDay[next.day.id]?.data?.items?.find((item) => item.item_id === next.item.id && item.status === 'available')
  const name = (member) => member.user_name || member.user_email || member.user_id
  const runAction = async (title, message, action) => {
    if (!await confirm({ title, message, confirmLabel: title, cancelLabel: t('cancel'), danger: true })) return
    try { setError(''); await action() } catch { setError(t('actionFailed')) }
  }
  const deleteDay = (day) => runAction(t('deleteDay'), `${day.title || `${t('day')} ${day.day_number}`}: ${(day.items || []).length} ${t('activitiesDeleted')}`, async () => { await itineraryDayService.delete(day.id); await loadTrip() })
  const deleteItem = (item) => runAction(t('deleteActivity'), `${item.title}: ${t('activityDeleted')}`, async () => { await itineraryItemService.delete(item.id); await loadTrip() })
  const lastDate = days.map((day) => day.date?.slice(0, 10)).filter(Boolean).sort().at(-1) || trip.start_date?.slice(0, 10)
  const nextDate = lastDate ? new Date(`${lastDate}T12:00:00`) : null
  if (nextDate) nextDate.setDate(nextDate.getDate() + (days.length ? 1 : 0))
  const nextDayNumber = Math.max(0, ...days.map((day) => Number(day.day_number) || 0)) + 1
  return <section className="trip-detail-screen">
    <header className="trip-detail-header">
      <div className="trip-header-actions"><Link to="/trips" aria-label={t('backTrips')}><ArrowLeft aria-hidden="true" /></Link><button type="button" aria-label={t('tripSettings')} onClick={() => setShowSettings(true)}><Settings aria-hidden="true" /></button></div>
      <h1>{trip.title}</h1><p>{formatDateRange(trip.start_date, trip.end_date, locale)}</p>
      <div className="trip-header-members"><button type="button" className="avatar-stack" aria-expanded={showMembers} aria-controls="trip-member-list" onClick={() => setShowMembers(!showMembers)} aria-label={t('showMembers')}>{members.map((member) => <span className="avatar" key={member.id}>{member.avatar_url ? <img src={member.avatar_url} alt="" /> : String(name(member) || '').trim().charAt(0).toLocaleUpperCase(locale)}</span>)}</button><span className="trip-role stamp">{t(access.currentRole)}</span>{access.canManageMembers && <Link to={`/trips/${trip.id}/members/add`}>{t('invite')}</Link>}</div>
    </header>
    <section className="today-strip" aria-label={stripLabel}><span className="today-label">{stripLabel}</span>{next ? <div><time>{formatTime(next.item.start_time) || '––:––'}</time><strong className="highlight">{next.item.title}</strong>{nextWeather && <span>{t('weatherForecast')}: {nextWeather.forecast_type === 'hourly' ? `${Math.round(nextWeather.temperature_c)}°C` : `${Math.round(nextWeather.min_temperature_c)}–${Math.round(nextWeather.max_temperature_c)}°C`}</span>}{next.item.location_name && <span>{next.item.location_name} <a href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(next.item.latitude != null && next.item.longitude != null ? `${next.item.latitude},${next.item.longitude}` : next.item.location_name)}`} target="_blank" rel="noopener noreferrer">{t('openMap')}</a></span>}</div> : <strong>{status === 'past' ? t('tripEnded') : status === 'upcoming' ? `${t('startsIn')} ${countdown(trip.start_date)} ${t('days')}` : t('noNextActivity')}</strong>}</section>
    <div className="trip-detail-layout"><section><div className="trip-timeline-heading"><h2>{t('itinerary')}</h2></div><DayTimeline addDayLink={`/trips/${trip.id}/days/new`} addDayState={{ nextDayNumber, nextDate: nextDate ? `${nextDate.getFullYear()}-${String(nextDate.getMonth() + 1).padStart(2, '0')}-${String(nextDate.getDate()).padStart(2, '0')}` : '' }} canEdit={access.canEdit} currency={trip.currency_code} days={days} onDeleteDay={deleteDay} onDeleteItem={deleteItem} onDayExpanded={requestWeather} onRetryWeather={(day) => requestWeather(day, true)} weatherByDay={weatherByDay} /></section><aside className="trip-map-column"><TripMapOverview days={days} /></aside></div>
    <div className="trip-meta-strip"><span>{days.length} {t('days')}</span><span>{itemCount} {t('activities')}</span><span>{t('estimatedCost')}: {formatMoney(cost, trip.currency_code || 'IDR', locale)}</span></div>
    <ErrorBanner message={error} />
    <section id="trip-member-list" hidden={!showMembers} className="trip-members"><h2>{t('membersTitle')}</h2><p>{t('roleLegend')}</p>{members.map((member) => <article key={member.id} className="trip-member"><span className="avatar">{member.avatar_url ? <img src={member.avatar_url} alt="" /> : String(name(member) || '').trim().charAt(0).toLocaleUpperCase(locale)}</span><span><strong>{name(member)}</strong><small>{t(member.role)}</small></span>{access.canManageMembers && member.role !== 'owner' && <span className="trip-member-actions"><Link className="chip-action" state={{ member }} to={`/trips/${trip.id}/members/${member.id}/role`}>{t('editRole')}</Link><button className="chip-action chip-action--danger" type="button" onClick={() => runAction(t('removeMember'), `${name(member)}: ${t('memberLosesAccess')}`, async () => { await tripMemberService.remove(trip.id, member.id); await loadTrip() })}>{t('removeMember')}</button></span>}</article>)}</section>
    {showSettings && <div className="dialog-backdrop" onClick={() => setShowSettings(false)}><section className="dialog-card" role="dialog" aria-modal="true" aria-labelledby="trip-settings-title" onClick={(event) => event.stopPropagation()}><div className="trip-settings-heading"><h2 id="trip-settings-title">{t('tripSettings')}</h2><button type="button" aria-label={t('close')} onClick={() => setShowSettings(false)}><X aria-hidden="true" /></button></div>{access.canEdit && <Link className="settings-row" to={`/trips/${trip.id}/edit`}><Pencil aria-hidden="true" size={20} />{t('editTrip')}</Link>}{access.canLeave && <button className="settings-row" type="button" onClick={() => { setShowSettings(false); runAction(t('leaveTrip'), `${trip.title}: ${t('memberLosesAccess')}`, async () => { await tripMemberService.leaveTrip(trip.id); navigate('/trips', { replace: true }) }) }}><LogOut aria-hidden="true" size={20} />{t('leaveTrip')}</button>}{access.canDelete && <button className="settings-row settings-row--danger" type="button" onClick={() => { setShowSettings(false); runAction(t('deleteTrip'), `${trip.title}: ${days.length} ${t('days')}, ${itemCount} ${t('activitiesDeleted')}`, async () => { await tripService.delete(trip.id); navigate('/trips', { replace: true }) }) }}><Trash2 aria-hidden="true" size={20} />{t('deleteTrip')}</button>}</section></div>}
    <ConfirmDialog {...dialogProps} />
  </section>
}
export default TripDetail
