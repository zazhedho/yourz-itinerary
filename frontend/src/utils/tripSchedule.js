const calendarDay = (value) => {
  const match = String(value || '').match(/^(\d{4})-(\d{2})-(\d{2})/)
  if (!match) return null
  const [, year, month, day] = match.map(Number)
  const date = new Date(Date.UTC(year, month - 1, day))
  return date.getUTCFullYear() === year && date.getUTCMonth() === month - 1 && date.getUTCDate() === day ? date.getTime() : null
}

const today = (now) => Date.UTC(now.getFullYear(), now.getMonth(), now.getDate())

export const countdown = (date, now = new Date()) => {
  const day = calendarDay(date)
  return day === null ? null : Math.round((day - today(now)) / 86400000)
}

export const tripStatus = (trip, now = new Date()) => {
  const start = countdown(trip.start_date, now)
  const end = countdown(trip.end_date || trip.start_date, now)
  if (start !== null && start > 0) return 'upcoming'
  if (end !== null && end < 0) return 'past'
  return 'ongoing'
}

export const nextActivity = (days, now = new Date()) => {
  const candidates = days.flatMap((day) => (day.items || []).map((item) => ({ day, item })))
    .filter(({ day, item }) => {
      const difference = countdown(day.date, now)
      if (difference === null || difference < 0) return false
      return difference > 0 || !item.start_time || item.start_time.slice(0, 5) >= `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`
    })
  candidates.sort ( (a, b) => `${a.day.date.slice(0, 10)} ${a.item.start_time || ''}`.localeCompare(`${b.day.date.slice(0, 10)} ${b.item.start_time || ''}`))
  return candidates[0] || null
}
