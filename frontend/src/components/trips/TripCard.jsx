import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { useT } from '../../i18n/useT'
import { getDestinationPhoto } from '../../services/unsplashService'
import { formatDateRange } from '../../utils/formatters'
import { countdown, tripStatus } from '../../utils/tripSchedule'

const photos = new Map()

const TripCard = ({ trip, now }) => {
  const { t, locale } = useT()
  const [photo, setPhoto] = useState(null)
  const destination = trip.destination?.trim() || ''

  useEffect(() => {
    let active = true
    if (!destination) return () => { active = false }
    const key = destination.toLowerCase()
    if (!photos.has(key)) photos.set(key, getDestinationPhoto(destination).catch(() => null))
    photos.get(key).then((url) => { if (active) setPhoto(url) }).catch(() => { if (active) setPhoto(null) })
    return () => { active = false }
  }, [destination])

  const status = tripStatus(trip, now)
  const days = countdown(trip.start_date, now)
  const members = trip.members || []
  const memberCount = trip.member_count || members.length || 1

  return (
    <Link className="trip-ticket" to={`/trips/${trip.id}`}>
      <div className="trip-ticket-main">
        <h2>{trip.title}</h2>
        <p className="trip-ticket-date">{formatDateRange(trip.start_date, trip.end_date, locale)}</p>
        <p className="trip-ticket-destination">{destination || t('destinationUnset')}</p>
        <div className="trip-ticket-members">
          <span className="trip-avatars" aria-hidden="true">{members.length ? members.slice(0, 3).map((member, index) => <span key={member.user_id || index}>{(member.user_name || member.user_email || '?').charAt(0).toUpperCase()}</span>) : <span>{memberCount}</span>}</span>
          <span>{memberCount} {t(memberCount === 1 ? 'member' : 'members')}</span>
        </div>
      </div>
      <div className="trip-ticket-stub">
        <span className="trip-ticket-status">{status === 'upcoming' && days !== null ? `${t('countdownPrefix')}-${days}` : t(status)}</span>
        <div className="trip-ticket-image">{photo ? <img src={photo} alt="" loading="lazy" onError={() => setPhoto(null)} /> : <span aria-hidden="true">{(destination || trip.title || '?').charAt(0).toUpperCase()}</span>}</div>
      </div>
    </Link>
  )
}

export default TripCard
