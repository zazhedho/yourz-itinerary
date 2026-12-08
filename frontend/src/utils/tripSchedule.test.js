import { describe, expect, it } from 'vitest'
import { tripStatus, countdown, nextActivity } from './tripSchedule'

const now = new Date(2026, 5, 10, 10, 0)

describe('trip schedule', () => {
  it('classifies trips using inclusive local calendar dates', () => {
    expect(tripStatus({ start_date: '2026-06-10', end_date: '2026-06-12' }, now)).toBe('ongoing')
    expect(tripStatus({ start_date: '2026-06-11', end_date: '2026-06-12' }, now)).toBe('upcoming')
    expect(tripStatus({ start_date: '2026-06-01', end_date: '2026-06-09' }, now)).toBe('past')
  })

  it('calculates days by calendar date', () => {
    expect(countdown('2026-06-22', now)).toBe(12)
    expect(countdown('invalid', now)).toBeNull()
  })

  it('finds the next activity in chronological order', () => {
    const days = [{ date: '2026-06-11', items: [{ title: 'Tomorrow', start_time: '09:00' }] }, { date: '2026-06-10', items: [{ title: 'Later', start_time: '12:00' }, { title: 'Earlier', start_time: '09:00' }] }]
    expect(nextActivity(days, now).item.title).toBe('Later')
  })
})
