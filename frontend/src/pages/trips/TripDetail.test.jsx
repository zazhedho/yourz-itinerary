import { act, fireEvent, render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { I18nProvider } from '../../i18n/I18nProvider'
import TripDetail from './TripDetail'
import invitationService from '../../services/invitationService'
import tripService from '../../services/tripService'
import weatherService from '../../services/weatherService'

vi.mock('../../hooks/useAuth', () => ({ useAuth: () => ({ user: { id: 'me' } }) }))
vi.mock('../../services/invitationService')
vi.mock('../../services/weatherService', () => ({ default: { getByDay: vi.fn().mockResolvedValue({ data: { data: {} } }) } }))
vi.mock('../../services/tripService', () => ({ default: { getById: vi.fn(), delete: vi.fn() } }))
vi.mock('../../components/maps/TripMapOverview', () => ({ default: () => null }))
const fixture = (start, end, role = 'owner') => ({ id: 'trip', title: 'Japan trip', start_date: start, end_date: end, current_member_role: role, currency_code: 'JPY', members: [], days: [{ id: 'one', trip_id: 'trip', day_number: 1, date: start, items: [{ id: 'activity', title: 'Museum', start_time: '23:59', location_name: 'Tokyo' }] }] })
const show = async (trip) => {
  tripService.getById.mockResolvedValue({ data: { data: trip } })
  render(<I18nProvider><MemoryRouter initialEntries={['/trips/trip']}><Routes><Route path="/trips/:tripId" element={<TripDetail />} /></Routes></MemoryRouter></I18nProvider>)
  await screen.findByRole('heading', { name: 'Japan trip' })
}
beforeEach(() => {
  vi.stubGlobal('localStorage', { getItem: () => 'en', setItem: vi.fn() })
  vi.clearAllMocks()
  vi.useFakeTimers({ shouldAdvanceTime: true })
  vi.setSystemTime(new Date('2026-06-15T12:00:00'))
  invitationService.list.mockResolvedValue({ data: { data: [] } })
})
afterEach(() => {
  vi.useRealTimers()
  vi.unstubAllGlobals()
})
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

  it.each(['viewer', 'editor'])('does not fetch or show invitations for a %s', async (role) => {
    await show(fixture('2026-06-15', '2026-06-16', role))

    expect(screen.queryByRole('heading', { name: 'Pending invitations' })).not.toBeInTheDocument()
    expect(invitationService.list).not.toHaveBeenCalled()
  })

  it('shows the owner the invited email, role, expiry and expired state', async () => {
    const expiresAt = '2026-06-14T06:00:00Z'
    invitationService.list.mockResolvedValueOnce({ data: { data: [
      { id: 'invite-1', email: 'friend@example.com', role: 'editor', expires_at: expiresAt },
    ] } })
    await show(fixture('2026-06-15', '2026-06-16'))

    const list = screen.getByRole('region', { name: 'Pending invitations' })
    expect(await within(list).findByText('friend@example.com')).toBeVisible()
    expect(within(list).getByText('Editor')).toBeVisible()
    expect(within(list).getByText(/^Expires /)).toHaveAttribute('datetime', expiresAt)
    expect(within(list).getByText('Expired')).toBeVisible()
    expect(invitationService.list).toHaveBeenCalledWith('trip')
  })

  it('marks the invitation expired when its deadline passes on the open page', async () => {
    const expiresAt = new Date(Date.now() + 5000).toISOString()
    invitationService.list.mockResolvedValueOnce({ data: { data: [
      { id: 'invite-1', email: 'friend@example.com', role: 'viewer', expires_at: expiresAt },
    ] } })
    await show(fixture('2026-06-15', '2026-06-16'))

    expect(await screen.findByText('friend@example.com')).toBeVisible()
    expect(screen.queryByText('Expired')).not.toBeInTheDocument()
    await act(async () => { await vi.advanceTimersByTimeAsync(5001) })
    expect(screen.getByText('Expired')).toBeVisible()
  })

  it('revokes an invitation only after confirmation', async () => {
    invitationService.list.mockResolvedValueOnce({ data: { data: [
      { id: 'invite-1', email: 'friend@example.com', role: 'viewer', expires_at: '2026-06-16T12:00:00Z' },
    ] } })
    invitationService.revoke.mockResolvedValueOnce({})
    const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime })
    await show(fixture('2026-06-15', '2026-06-16'))

    await user.click(await screen.findByRole('button', { name: 'Revoke invitation' }))
    const dialog = screen.getByRole('dialog', { name: 'Revoke invitation' })
    expect(within(dialog).getByText(/friend@example.com/)).toBeVisible()
    expect(invitationService.revoke).not.toHaveBeenCalled()
    await user.click(within(dialog).getByRole('button', { name: 'Revoke invitation' }))

    expect(invitationService.revoke).toHaveBeenCalledWith('trip', 'invite-1')
    expect(await screen.findByText('No pending invitations.')).toBeVisible()
  })

  it('explains the resend cooldown and leaves the invitation visible', async () => {
    invitationService.list.mockResolvedValueOnce({ data: { data: [
      { id: 'invite-1', email: 'friend@example.com', role: 'viewer', expires_at: '2026-06-16T12:00:00Z' },
    ] } })
    invitationService.resend.mockRejectedValueOnce({ response: { status: 429 } })
    const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime })
    await show(fixture('2026-06-15', '2026-06-16'))

    await user.click(await screen.findByRole('button', { name: 'Resend' }))

    expect(invitationService.resend).toHaveBeenCalledWith('trip', 'invite-1')
    expect(await screen.findByText(/wait at least one minute/i)).toBeVisible()
    expect(screen.getByText('friend@example.com')).toBeVisible()
  })

  it('refreshes an expired invitation after a resend that rotated the link but failed to send', async () => {
    const invitation = { id: 'invite-1', email: 'friend@example.com', role: 'viewer', expires_at: '2026-06-14T12:00:00Z' }
    const expiresAt = '2026-06-16T12:00:00Z'
    invitationService.list
      .mockResolvedValueOnce({ data: { data: [invitation] } })
      .mockResolvedValueOnce({ data: { data: [{ ...invitation, expires_at: expiresAt }] } })
    invitationService.resend.mockRejectedValueOnce({ response: { status: 502 } })
    const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime })
    await show(fixture('2026-06-15', '2026-06-16'))

    expect(await screen.findByText('Expired')).toBeVisible()
    await user.click(screen.getByRole('button', { name: 'Resend' }))

    expect(await screen.findByText('The invitation email could not be delivered. Try again.')).toBeVisible()
    expect(await screen.findByText(/^Expires /)).toHaveAttribute('datetime', expiresAt)
    expect(screen.queryByText('Expired')).not.toBeInTheDocument()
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
