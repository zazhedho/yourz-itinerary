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

  const tape = ['coral', 'mustard', 'sky', 'leaf'][Math.abs([...String(trip.id)].reduce((sum, ch) => sum + ch.charAt(0).codePointAt(0), 0)) % 4]
  return (
    <Link className={`trip-book trip-book--${status}`} to={`/trips/${trip.id}`}>
      <div className="trip-book-photo">
        <span className={`washi washi--${tape}`} aria-hidden="true" />
        {photo ? <img src={photo} alt="" loading="lazy" onError={() => setPhoto(null)} /> : <span className="trip-book-initial" aria-hidden="true">{(destination || trip.title || '?').charAt(0).toUpperCase()}</span>}
      </div>
      <div className="trip-book-body">
        <span className={status === 'ongoing' ? 'trip-book-status highlight' : 'trip-book-status stamp'}>{status === 'upcoming' && days !== null ? `${t('countdownPrefix')}-${days}` : t(status)}</span>
        <h2>{trip.title}</h2>
        <p className="trip-book-destination">{destination || t('destinationUnset')}</p>
        <p className="trip-book-date">{formatDateRange(trip.start_date, trip.end_date, locale)}</p>
        <div className="trip-book-members">
          <span className="trip-avatars" aria-hidden="true">{members.length ? members.slice(0, 3).map((member, index) => <span key={member.user_id || index}>{(member.user_name || member.user_email || '?').charAt(0).toUpperCase()}</span>) : <span>{memberCount}</span>}</span>
          <span>{memberCount} {t(memberCount === 1 ? 'member' : 'members')}</span>
        </div>
      </div>
    </Link>
  )
}

export default TripCard
