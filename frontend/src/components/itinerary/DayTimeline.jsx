import { ChevronDown, MoreHorizontal, MapPin } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import ItemWeather from '../weather/ItemWeather'
import WeatherSheet from '../weather/WeatherSheet'
import { useT } from '../../i18n/useT'
import { formatDate, formatMoney, formatTime } from '../../utils/formatters'
import { countdown } from '../../utils/tripSchedule'
import itineraryItemService from '../../services/itineraryItemService'
import ReorderList from './ReorderList'

const DayTimeline = ({ days = [], currency = 'IDR', canEdit = true, onDeleteDay, onDeleteItem, onDayExpanded, onRetryWeather, weatherByDay = {} }) => {
  const { t, locale } = useT()
  const defaultDay = days.find((day) => countdown(day.date) === 0) || days[0]
  const [expandedDays, setExpandedDays] = useState(() => defaultDay ? { [defaultDay.id]: true } : {})
  const [showPast, setShowPast] = useState(false)
  const [menu, setMenu] = useState('')
  const [orders, setOrders] = useState({})
  const [moving, setMoving] = useState(false)
  const [announcement, setAnnouncement] = useState('')
  const [reorderError, setReorderError] = useState('')
  const move = async (day, items, from, to) => {
    const next = [...items]
    const [item] = next.splice(from, 1)
    next.splice(to, 0, item)
    setMoving(true); setReorderError('')
    try {
      await itineraryItemService.reorder(day.id, next.map((entry) => entry.id))
      setOrders((current) => ({ ...current, [day.id]: { source: day.items, items: next } }))
      setAnnouncement(`${item.title} ${t('movedPosition')} ${to + 1} ${t('ofPosition')} ${next.length}`)
    } catch { setReorderError(t('reorderFailed')) }
    finally { setMoving(false) }
  }
  const [selectedWeather, setSelectedWeather] = useState(null)
  const [weatherTrigger, setWeatherTrigger] = useState(null)
  const weatherRequested = useRef({})
  useEffect(() => {
    days.forEach((day) => {
      if (expandedDays[day.id] && !weatherRequested.current[day.id] && (day.items || []).some((item) => item.latitude != null && item.longitude != null)) {
        weatherRequested.current[day.id] = true
        onDayExpanded?.(day)
      }
    })
  }, [days, expandedDays, onDayExpanded])

  if (!days.length) return <div className="ticket-empty">{t(canEdit ? 'emptyDaysEditor' : 'emptyDays')}</div>
  return <div className="day-timeline">
    <p className="ticket-announcement" aria-live="polite">{announcement}</p>
    {reorderError && <p role="alert">{reorderError}</p>}
    {(() => {
      const today = days.find((day) => countdown(day.date) === 0)
      const past = today ? days.filter((day) => countdown(day.date) !== null && countdown(day.date) < 0) : []
      const ordered = today ? [today, ...days.filter((day) => day !== today && !past.includes(day))] : days
      const renderDay = (day) => {
      const items = orders[day.id] && orders[day.id].source === day.items ? orders[day.id].items : day.items || []
      const open = Boolean(expandedDays[day.id])
      const weather = weatherByDay[day.id]
      return <section className={`day-ticket ${countdown(day.date) < 0 ? 'day-ticket-past' : countdown(day.date) === 0 ? 'day-ticket-today' : ''}`} key={day.id}>
        <div className="ticket-header">
          <button className="ticket-toggle" type="button" aria-expanded={open} aria-controls={`day-${day.id}`} onClick={() => setExpandedDays((prev) => ({ ...prev, [day.id]: !open }))}>
            <span className="ticket-heading"><span>{t('day')} {day.day_number}</span><strong>{day.title || formatDate(day.date, locale) || t('dayPlan')}</strong><ChevronDown size={18} aria-hidden="true" /></span>
            <span className="ticket-stub"><strong>{countdown(day.date) === null ? '–' : countdown(day.date) === 0 ? t('today') : countdown(day.date) < 0 ? t('done') : `${t('countdownPrefix')}-${countdown(day.date)}`}</strong><span>{formatDate(day.date, locale)}</span><span>{(day.items || []).length} {t('activities')}</span></span>
          </button>
          {canEdit && <div className="ticket-menu"><button type="button" className="ticket-menu-trigger" aria-label={`${t('dayOptions')} ${day.day_number}`} aria-expanded={menu === `day-${day.id}`} onClick={() => setMenu(menu === `day-${day.id}` ? '' : `day-${day.id}`)}><MoreHorizontal aria-hidden="true" /></button>
            {menu === `day-${day.id}` && <div className="ticket-menu-list"><Link state={{ day }} to={`/itinerary-days/${day.id}/edit`}>{t('editDay')}</Link><button className="ticket-delete" type="button" onClick={() => { setMenu(''); onDeleteDay?.(day) }}>{t('deleteDay')}</button></div>}
          </div>}
        </div>
        <div id={`day-${day.id}`} hidden={!open} className="ticket-body">
          {weather?.loading && <p role="status">{t('loadingWeather')}</p>}
          {weather?.error && <div role="alert">{t('weatherUnavailable')} <button type="button" onClick={() => onRetryWeather?.(day)}>{t('tryAgain')}</button></div>}
          {weather?.data?.status === 'out_of_range' && <p>{t('weatherRange')}</p>}
          {weather?.data?.status === 'past_date' && <p>{t('weatherPast')}</p>}
          {['limit_reached', 'provider_unavailable'].includes(weather?.data?.status) && <p>{t('weatherUnavailable')} {weather.data.status === 'provider_unavailable' && <button type="button" onClick={() => onRetryWeather?.(day)}>{t('tryAgain')}</button>}</p>}
          {items.length ? items.map((item, index) => <article className="ticket-item" key={item.id}>
            <div className="item-time-column"><time>{formatTime(item.start_time) || '––:––'}{item.end_time && ` – ${formatTime(item.end_time)}`}</time><ItemWeather weather={weather?.data?.items?.find((entry) => entry.item_id === item.id)} onOpen={(event) => { setSelectedWeather(weather?.data?.items?.find((entry) => entry.item_id === item.id)); setWeatherTrigger(event.currentTarget) }} /></div>
            <div className="ticket-item-content"><h3>{item.title}</h3>{item.description && <p>{item.description}</p>}{item.location_name && <a href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(item.latitude != null && item.longitude != null ? `${item.latitude},${item.longitude}` : item.location_name)}`} target="_blank" rel="noopener noreferrer"><MapPin size={14} aria-hidden="true" /> {item.location_name}</a>}<p>{formatMoney(item.cost_estimate, currency, locale)}</p></div>
            {canEdit && <ReorderList item={item} index={index} count={items.length} disabled={moving} onMove={(from, to) => move(day, items, from, to)} />}
            {canEdit && <div className="ticket-menu"><button type="button" className="ticket-menu-trigger" aria-label={`${t('activityOptions')}: ${item.title}`} aria-expanded={menu === `item-${item.id}`} onClick={() => setMenu(menu === `item-${item.id}` ? '' : `item-${item.id}`)}><MoreHorizontal aria-hidden="true" /></button>{menu === `item-${item.id}` && <div className="ticket-menu-list"><Link state={{ item, tripId: day.trip_id }} to={`/itinerary-items/${item.id}/edit`}>{t('editActivity')}</Link><button className="ticket-delete" type="button" onClick={() => { setMenu(''); onDeleteItem?.(item) }}>{t('deleteActivity')}</button></div>}</div>}
          </article>) : <p>{t('emptyActivities')}</p>}
          {weather?.data?.items?.some((entry) => entry.status === 'available') && <p translate="no">Google Maps</p>}
          {canEdit && <Link className="ticket-add" state={{ tripId: day.trip_id }} to={`/itinerary-days/${day.id}/items/new`}>+ {t('addActivity')}</Link>}
        </div>
      </section>
      }
      return <>{ordered.map((day, index) => <div className="ticket-group" key={day.id}>{renderDay(day)}{index === 0 && past.length > 0 && <><button className="past-days-toggle" type="button" aria-expanded={showPast} onClick={() => setShowPast(!showPast)}>{t('pastDays')} ({past.length})</button>{showPast && past.map(renderDay)}</>}</div>)}</>
    })()}
    <WeatherSheet onClose={() => setSelectedWeather(null)} returnFocus={weatherTrigger} weather={selectedWeather} />
  </div>
}
export default DayTimeline
