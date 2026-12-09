import { fireEvent, render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import en from '../../i18n/en'
import TripDetail from './TripDetail'
import tripService from '../../services/tripService'
import weatherService from '../../services/weatherService'

vi.mock('../../i18n/useT', () => ({ useT: () => ({ t: (key) => en[key] || key, locale: 'en-US' }) }))
vi.mock('../../hooks/useAuth', () => ({ useAuth: () => ({ user: { id: 'me' } }) }))
vi.mock('../../services/weatherService', () => ({ default: { getByDay: vi.fn().mockResolvedValue({ data: { data: {} } }) } }))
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
  it('uses a map link for the next activity coordinates', async () => {
    const trip = fixture('2026-06-15', '2026-06-16')
    Object.assign(trip.days[0].items[0], { latitude: 0, longitude: 139.7 })
    await show(trip)
    const strip = screen.getByRole('region', { name: 'Today' })
    expect(within(strip).getByRole('link', { name: 'Open map' })).toHaveAttribute('href', 'https://www.google.com/maps/search/?api=1&query=0%2C139.7')
  })
  it.each([
    [{ forecast_type: 'hourly', temperature_c: 24.7 }, '25°C'],
    [{ forecast_type: 'daily', min_temperature_c: 18.3, max_temperature_c: 25.6 }, '18–26°C'],
  ])('shows the next activity forecast for %j', async (forecast, temperature) => {
    const trip = fixture('2026-06-15', '2026-06-16')
    Object.assign(trip.days[0].items[0], { latitude: 0, longitude: 139.7 })
    weatherService.getByDay.mockResolvedValueOnce({
      data: { data: { items: [{ item_id: 'activity', status: 'available', ...forecast }] } },
    })
    await show(trip)
    expect(await within(screen.getByRole('region', { name: 'Today' })).findByText(`Weather forecast: ${temperature}`)).toBeInTheDocument()
  })

  it('names the trip and its contents before deletion', async () => {
    const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime })
    await show(fixture('2026-06-15', '2026-06-16'))
    const trigger = screen.getByRole('button', { name: 'Trip settings' })
    await user.click(trigger)
    const settings = screen.getByRole('dialog', { name: 'Trip settings' })
    expect(settings.tagName).toBe('DIALOG')
    expect(within(settings).getByRole('button', { name: 'Close' })).toHaveFocus()
    fireEvent(settings, new Event('cancel', { cancelable: true }))
    expect(trigger).toHaveFocus()

    await user.click(trigger)
    await user.click(within(screen.getByRole('dialog')).getByRole('button', { name: 'Delete trip' }))
    const dialog = screen.getByRole('dialog', { name: 'Delete trip' })
    expect(within(dialog).getByText(/Japan trip: 1 days, 1 activities/)).toBeInTheDocument()
    expect(within(dialog).getByRole('button', { name: 'Delete trip' })).toBeInTheDocument()
    await user.click(within(dialog).getByRole('button', { name: 'Cancel' }))
    expect(trigger).toHaveFocus()
  })
})
