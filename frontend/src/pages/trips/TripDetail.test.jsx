import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import en from '../../i18n/en'
import TripDetail from './TripDetail'
import tripService from '../../services/tripService'

vi.mock('../../i18n/useT', () => ({ useT: () => ({ t: (key) => en[key] || key, locale: 'en-US' }) }))
vi.mock('../../hooks/useAuth', () => ({ useAuth: () => ({ user: { id: 'me' } }) }))
vi.mock('../../services/tripService', () => ({ default: { getById: vi.fn(), delete: vi.fn() } }))
vi.mock('../../components/maps/TripMapOverview', () => ({ default: () => null }))
const fixture = (start, end, role = 'owner') => ({ id: 'trip', title: 'Japan trip', start_date: start, end_date: end, current_member_role: role, currency_code: 'JPY', members: [], days: [{ id: 'one', trip_id: 'trip', day_number: 1, date: start, items: [{ id: 'activity', title: 'Museum', start_time: '23:59', location_name: 'Tokyo' }] }] })
const show = async (trip) => {
  tripService.getById.mockResolvedValue({ data: { data: trip } })
  render(<MemoryRouter initialEntries={['/trips/trip']}><Routes><Route path="/trips/:tripId" element={<TripDetail />} /></Routes></MemoryRouter>)
  await screen.findByRole('heading', { name: 'Japan trip' })
}
beforeEach(() => { vi.useFakeTimers({ shouldAdvanceTime: true }); vi.setSystemTime(new Date('2026-06-15T12:00:00')) })
afterEach(() => vi.useRealTimers())
describe('TripDetail', () => {
  it.each([['2026-06-15', '2026-06-16', 'Museum'], ['2026-06-16', '2026-06-17', 'Museum'], ['2026-06-10', '2026-06-11', 'This trip has ended.']])('shows the next state for %s', async (start, end, copy) => {
    await show(fixture(start, end))
    expect(screen.getByText(copy, { selector: '.today-strip strong' })).toBeInTheDocument()
  })
  it('labels a future next activity with its day instead of today', async () => {
    const trip = fixture('2026-06-15', '2026-06-17')
    trip.days[0].date = '2026-06-16'
    trip.days[0].title = 'Second day'
    await show(trip)
    expect(screen.getByText('Second day', { selector: '.today-label' })).toBeInTheDocument()
  })
  it('shows a countdown when an upcoming trip has no activities', async () => {
    const trip = fixture('2026-06-18', '2026-06-19')
    trip.days[0].items = []
    await show(trip)
    expect(within(screen.getByRole('region', { name: 'Upcoming' })).getByText('Starts in 3 days')).toBeInTheDocument()
  })
  it('does not label an empty ongoing schedule Today', async () => {
    const trip = fixture('2026-06-15', '2026-06-16')
    trip.days[0].items = []
    await show(trip)
    expect(screen.getByRole('region', { name: 'Itinerary' })).toBeInTheDocument()
  })
  it('hides editing actions for a viewer', async () => {
    await show(fixture('2026-06-15', '2026-06-16', 'viewer'))
    expect(screen.queryByRole('link', { name: /add activity|add day/i })).not.toBeInTheDocument()
    expect(screen.queryByRole('button', { name: /options/i })).not.toBeInTheDocument()
  })
  it('names the trip and its contents before deletion', async () => {
    const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime })
    await show(fixture('2026-06-15', '2026-06-16'))
    await user.click(screen.getByRole('button', { name: 'Trip settings' }))
    await user.click(screen.getByRole('button', { name: 'Delete trip' }))
    const dialog = screen.getByRole('dialog')
    expect(within(dialog).getByText(/Japan trip: 1 days, 1 activities/)).toBeInTheDocument()
    expect(within(dialog).getByRole('button', { name: 'Delete trip' })).toBeInTheDocument()
  })
})
