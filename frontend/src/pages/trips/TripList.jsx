import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import PageSkeleton from '../../components/common/PageSkeleton'
import RetryState from '../../components/common/RetryState'
import TripCard from '../../components/trips/TripCard'
import { useT } from '../../i18n/useT'
import tripService from '../../services/tripService'
import { getResponseData } from '../../services/api'
import { tripStatus } from '../../utils/tripSchedule'

const filters = ['upcoming', 'ongoing', 'past', 'all']

const TripResults = ({ filter, groups, now, onFilter, t, tripCount, visible }) => {
  const emptyMessage = tripCount ? 'noTripsInFilter' : 'noTrips'
  return (
    <>
      <fieldset className="trips-filters" aria-label={t('filterTrips')}>
        {filters.map((item) => <button key={item} type="button" aria-pressed={filter === item} onClick={() => onFilter(item)}>{t(item)} <span>{item === 'all' ? tripCount : groups[item].length}</span></button>)}
      </fieldset>
      {visible.length ? <div className="trip-list">{visible.map((trip) => <TripCard key={trip.id} trip={trip} now={now} />)}</div> : (
        <div className="trips-empty"><svg aria-hidden="true" className="trips-empty-route" viewBox="0 0 220 90" fill="none"><path d="M8 74 C 50 70, 40 20, 96 34 S 150 80, 196 24" stroke="currentColor" strokeWidth="3" strokeDasharray="2 9" strokeLinecap="round" /><circle cx="8" cy="74" r="6" fill="currentColor" /><path d="M196 8 a10 10 0 0 1 10 10 c0 9 -10 20 -10 20 s-10 -11 -10 -20 a10 10 0 0 1 10 -10z" fill="var(--washi-coral)" stroke="var(--color-ink)" strokeWidth="2" /><circle cx="196" cy="18" r="3.5" fill="var(--color-ink)" /></svg><p>{t(emptyMessage)}</p><Link className="trips-create" to="/trips/new">{t('createFirstTrip')}</Link></div>
      )}
    </>
  )
}

const TripList = () => {
  const { t } = useT()
  const [trips, setTrips] = useState([])
  const [filter, setFilter] = useState(null)
  const [error, setError] = useState(false)
  const [requestKey, setRequestKey] = useState(0)
  const [loadedKey, setLoadedKey] = useState(null)

  useEffect(() => {
    let active = true
    tripService.getAll().then((response) => {
      if (active) { setTrips(getResponseData(response) || []); setError(false) }
    }).catch(() => {
      if (active) setError(true)
    }).finally(() => {
      if (active) setLoadedKey(requestKey)
    })
    return () => { active = false }
  }, [requestKey])

  const now = new Date()
  const groups = { upcoming: [], ongoing: [], past: [] }
  trips.forEach((trip) => groups[tripStatus(trip, now)].push(trip))
  groups.upcoming.sort((a, b) => (a.start_date || '').localeCompare(b.start_date || ''))
  groups.ongoing.sort((a, b) => (a.start_date || '').localeCompare(b.start_date || ''))
  groups.past.sort((a, b) => (b.end_date || b.start_date || '').localeCompare(a.end_date || a.start_date || ''))
  let defaultFilter = 'all'
  if (groups.upcoming.length) defaultFilter = 'upcoming'
  if (groups.ongoing.length) defaultFilter = 'ongoing'
  const selectedFilter = filter || defaultFilter
  const visible = selectedFilter === 'all' ? [...groups.ongoing, ...groups.upcoming, ...groups.past] : groups[selectedFilter]

  let content
  if (loadedKey !== requestKey) {
    content = <PageSkeleton label={t('loadingTrips')} rows={3} />
  } else if (error) {
    content = <RetryState message={t('tripLoadError')} title={t('dataNotLoaded')} retryLabel={t('tryAgain')} onRetry={() => setRequestKey((key) => key + 1)} />
  } else {
    content = <TripResults filter={selectedFilter} groups={groups} now={now} onFilter={setFilter} t={t} tripCount={trips.length} visible={visible} />
  }

  return (
    <section className="trips-page">
      <header className="trips-header">
        <h1>{t('trips')}</h1>
        <Link className="trips-create" to="/trips/new">{t('createTrip')}</Link>
      </header>
      {content}
    </section>
  )
}

export default TripList
