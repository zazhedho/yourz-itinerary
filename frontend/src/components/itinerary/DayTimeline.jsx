import { MoreHorizontal, MapPin } from 'lucide-react'
import { useCallback, useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import ItemWeather from '../weather/ItemWeather'
import WeatherSheet from '../weather/WeatherSheet'
import { useT } from '../../i18n/useT'
import { formatDate, formatMoney, formatTime } from '../../utils/formatters'
import { countdown } from '../../utils/tripSchedule'
import itineraryItemService from '../../services/itineraryItemService'
import ReorderList from './ReorderList'

const washi = ['coral', 'mustard', 'sky', 'leaf']

// Closes the open options menu on Escape (returning focus to its trigger) or a pointer press outside it.
const useDismissMenu = (isOpen, close) => {
  useEffect(() => {
    if (!isOpen) return undefined
    const onPointerDown = (event) => {
      if (!event.target.closest?.('.journal-menu')) close()
    }
    const onKeyDown = (event) => {
      if (event.key !== 'Escape') return
      document.querySelector('.journal-menu-trigger[aria-expanded="true"]')?.focus()
      close()
    }
    document.addEventListener('pointerdown', onPointerDown)
    document.addEventListener('keydown', onKeyDown)
    return () => {
      document.removeEventListener('pointerdown', onPointerDown)
      document.removeEventListener('keydown', onKeyDown)
    }
  }, [isOpen, close])
}

const DayTimeline = ({ days = [], currency = 'IDR', canEdit = true, onDeleteDay, onDeleteItem, onDayExpanded, onRetryWeather, weatherByDay = {} }) => {
  const { t, locale } = useT()
  const defaultDay = days.find((entry) => countdown(entry.date) === 0) || days.find((entry) => countdown(entry.date) > 0) || days[0]
  const [selectedId, setSelectedId] = useState(defaultDay?.id)
  const [menu, setMenu] = useState('')
  const closeMenu = useCallback(() => setMenu(''), [])
  useDismissMenu(menu !== '', closeMenu)
  const [orders, setOrders] = useState({})
  const [moving, setMoving] = useState(false)
  const [announcement, setAnnouncement] = useState('')
  const [reorderError, setReorderError] = useState('')
  const [selectedWeather, setSelectedWeather] = useState(null)
  const [weatherTrigger, setWeatherTrigger] = useState(null)
  const weatherRequested = useRef({})
  const tabRefs = useRef({})
  const day = days.find((entry) => entry.id === selectedId) || days[0]

  useEffect(() => {
    if (day && !weatherRequested.current[day.id] && (day.items || []).some((item) => item.latitude != null && item.longitude != null)) {
      weatherRequested.current[day.id] = true
      onDayExpanded?.(day)
    }
  }, [day, onDayExpanded])

  const move = async (target, items, from, to) => {
    const next = [...items]
    const [item] = next.splice(from, 1)
    next.splice(to, 0, item)
    setMoving(true); setReorderError('')
    try {
      await itineraryItemService.reorder(target.id, next.map((entry) => entry.id))
      setOrders((current) => ({ ...current, [target.id]: { source: target.items, items: next } }))
      setAnnouncement(`${item.title} ${t('movedPosition')} ${to + 1} ${t('ofPosition')} ${next.length}`)
    } catch { setReorderError(t('reorderFailed')) }
    finally { setMoving(false) }
  }
  const onTabKey = (event, index) => {
    const step = { ArrowRight: 1, ArrowLeft: -1 }[event.key]
    let target = null
    if (event.key === 'Home') target = 0
    else if (event.key === 'End') target = days.length - 1
    else if (step) target = (index + step + days.length) % days.length
    if (target === null) return
    event.preventDefault()
    setSelectedId(days[target].id)
    tabRefs.current[days[target].id]?.focus()
  }

  if (!days.length) return <div className="journal-empty">{t(canEdit ? 'emptyDaysEditor' : 'emptyDays')}</div>
  const items = orders[day.id] && orders[day.id].source === day.items ? orders[day.id].items : day.items || []
  const weather = weatherByDay[day.id]
  const diff = countdown(day.date)
  return <div className="journal">
    <p className="journal-announcement" aria-live="polite">{announcement}</p>
    {reorderError && <p role="alert">{reorderError}</p>}
    <div className="journal-tabs" role="tablist" aria-label={t('itinerary')}>
      {days.map((entry, index) => {
        const entryDiff = countdown(entry.date)
        const selected = entry.id === day.id
        return <button aria-controls={`day-${entry.id}`} aria-selected={selected} className={`journal-tab journal-tab--${washi[index % washi.length]}${entryDiff === 0 ? ' is-today' : ''}${entryDiff !== null && entryDiff < 0 ? ' is-past' : ''}`} id={`tab-${entry.id}`} key={entry.id} onClick={() => setSelectedId(entry.id)} onKeyDown={(event) => onTabKey(event, index)} ref={(node) => { tabRefs.current[entry.id] = node }} role="tab" tabIndex={selected ? 0 : -1} type="button">
          <span className="journal-tab-day">{t('day')} {entry.day_number}</span>
          <span className="journal-tab-date">{formatDate(entry.date, locale)}</span>
        </button>
      })}
    </div>
    <section aria-labelledby={`tab-${day.id}`} className="journal-page paper-dots" id={`day-${day.id}`} role="tabpanel">
      <header className="journal-page-head">
        <div>
          <h3>{diff === 0 ? <span className="highlight">{day.title || formatDate(day.date, locale) || t('dayPlan')}</span> : (day.title || formatDate(day.date, locale) || t('dayPlan'))}</h3>
          <p className="journal-page-meta">{formatDate(day.date, locale)} · {(day.items || []).length} {t('activities')}{diff !== null && diff > 0 && ` · ${t('countdownPrefix')}-${diff}`} {diff !== null && diff < 0 && <span className="stamp">{t('done')}</span>}</p>
        </div>
        {canEdit && <div className="journal-menu"><button type="button" className="journal-menu-trigger" aria-label={`${t('dayOptions')} ${day.day_number}`} aria-expanded={menu === `day-${day.id}`} onClick={() => setMenu(menu === `day-${day.id}` ? '' : `day-${day.id}`)}><MoreHorizontal aria-hidden="true" /></button>
          {menu === `day-${day.id}` && <div className="journal-menu-list"><Link state={{ day }} to={`/itinerary-days/${day.id}/edit`}>{t('editDay')}</Link><button className="journal-delete" type="button" onClick={() => { setMenu(''); onDeleteDay?.(day) }}>{t('deleteDay')}</button></div>}
        </div>}
      </header>
      {canEdit && <Link className="journal-add" state={{ tripId: day.trip_id }} to={`/itinerary-days/${day.id}/items/new`}>+ {t('addActivity')}</Link>}
      {weather?.loading && <output style={{ display: 'block', margin: '1em 0' }}>{t('loadingWeather')}</output>}
      {weather?.error && <div role="alert">{t('weatherUnavailable')} <button className="chip-action" type="button" onClick={() => onRetryWeather?.(day)}>{t('tryAgain')}</button></div>}
      {weather?.data?.status === 'out_of_range' && <p>{t('weatherRange')}</p>}
      {weather?.data?.status === 'past_date' && <p>{t('weatherPast')}</p>}
      {['limit_reached', 'provider_unavailable'].includes(weather?.data?.status) && <p>{t('weatherUnavailable')} {weather.data.status === 'provider_unavailable' && <button className="chip-action" type="button" onClick={() => onRetryWeather?.(day)}>{t('tryAgain')}</button>}</p>}
      {items.length ? <ol className="journal-lines">{items.map((item, index) => <li className="journal-line" key={item.id}>
        <div className="journal-time"><time>{formatTime(item.start_time) || '––:––'}</time>{item.end_time && <span>{formatTime(item.end_time)}</span>}<ItemWeather weather={weather?.data?.items?.find((entry) => entry.item_id === item.id)} onOpen={(event) => { setSelectedWeather(weather?.data?.items?.find((entry) => entry.item_id === item.id)); setWeatherTrigger(event.currentTarget) }} /></div>
        <div className="journal-entry"><h4>{item.title}</h4>{item.description && <p className="journal-note">{item.description}</p>}{item.location_name && <a href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(item.latitude != null && item.longitude != null ? [item.latitude, item.longitude].join(',') : item.location_name)}`} target="_blank" rel="noopener noreferrer"><MapPin size={14} aria-hidden="true" /> {item.location_name}</a>}{Number(item.cost_estimate) > 0 && <p className="journal-cost">{formatMoney(item.cost_estimate, currency, locale)}</p>}</div>
        {canEdit && <div className="journal-tools"><ReorderList item={item} index={index} count={items.length} disabled={moving} onMove={(from, to) => move(day, items, from, to)} />
          <div className="journal-menu"><button type="button" className="journal-menu-trigger" aria-label={`${t('activityOptions')}: ${item.title}`} aria-expanded={menu === `item-${item.id}`} onClick={() => setMenu(menu === `item-${item.id}` ? '' : `item-${item.id}`)}><MoreHorizontal aria-hidden="true" /></button>{menu === `item-${item.id}` && <div className="journal-menu-list"><Link state={{ item, tripId: day.trip_id }} to={`/itinerary-items/${item.id}/edit`}>{t('editActivity')}</Link><button className="journal-delete" type="button" onClick={() => { setMenu(''); onDeleteItem?.(item) }}>{t('deleteActivity')}</button></div>}</div></div>}
      </li>)}</ol> : <p className="journal-empty">{t('emptyActivities')}</p>}
      {weather?.data?.items?.some((entry) => entry.status === 'available') && <p translate="no">Google Maps</p>}
    </section>
    <WeatherSheet onClose={() => setSelectedWeather(null)} returnFocus={weatherTrigger} weather={selectedWeather} />
  </div>
}
export default DayTimeline
