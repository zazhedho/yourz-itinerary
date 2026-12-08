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
  const selectedFilter = filter || (groups.ongoing.length ? 'ongoing' : groups.upcoming.length ? 'upcoming' : 'all')
  const visible = selectedFilter === 'all' ? [...groups.ongoing, ...groups.upcoming, ...groups.past] : groups[selectedFilter]

  return (
    <section className="trips-page">
      <header className="trips-header">
        <h1>{t('trips')}</h1>
        <Link className="trips-create" to="/trips/new">{t('createTrip')}</Link>
      </header>
      {loadedKey !== requestKey ? <PageSkeleton label={t('loadingTrips')} rows={3} /> : error ? (
        <RetryState message={t('tripLoadError')} title={t('dataNotLoaded')} retryLabel={t('tryAgain')} onRetry={() => setRequestKey((key) => key + 1)} />
      ) : (
        <>
          <div className="trips-filters" aria-label={t('filterTrips')} role="group">
            {filters.map((item) => <button key={item} type="button" aria-pressed={selectedFilter === item} onClick={() => setFilter(item)}>{t(item)} <span>{item === 'all' ? trips.length : groups[item].length}</span></button>)}
          </div>
          {visible.length ? <div className="trip-list">{visible.map((trip) => <TripCard key={trip.id} trip={trip} now={now} />)}</div> : (
            <div className="trips-empty"><p>{t(trips.length ? 'noTripsInFilter' : 'noTrips')}</p><Link className="trips-create" to="/trips/new">{t('createFirstTrip')}</Link></div>
          )}
        </>
      )}
    </section>
  )
}

export default TripList
