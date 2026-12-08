import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { createMemoryRouter, RouterProvider } from 'react-router-dom'
import { describe, expect, it, vi } from 'vitest'

import { I18nProvider } from '../../i18n/I18nProvider'
import itineraryItemService from '../../services/itineraryItemService'
import ItineraryItemForm from './ItineraryItemForm'

vi.mock('@react-google-maps/api', () => ({ useLoadScript: () => ({ isLoaded: false, loadError: true }) }))
vi.mock('../../hooks/useTripAccess', () => ({ default: () => ({ allowed: true, loading: false }) }))
vi.mock('../../services/itineraryItemService', () => ({ default: { create: vi.fn() } }))

const renderForm = () => {
  vi.stubGlobal('localStorage', { getItem: () => 'en', setItem: () => {} })
  const router = createMemoryRouter([{ path: '/days/:dayId/items/new', element: <ItineraryItemForm /> }, { path: '/trips/:tripId', element: <p>Trip detail</p> }], { initialEntries: [{ pathname: '/days/1/items/new', state: { tripId: 'trip-1' } }] })
  return render(<I18nProvider><RouterProvider router={router} /></I18nProvider>)
}

describe('ItineraryItemForm', () => {
  it('reveals coordinate inputs only when requested', async () => {
    const user = userEvent.setup()
    renderForm()
    expect(screen.getByLabelText('Latitude')).not.toBeVisible()
    await user.click(screen.getByText('Set coordinates manually'))
    expect(screen.getByLabelText('Latitude')).toBeVisible()
  })

  it('guards cancel and back after editing', async () => {
    const user = userEvent.setup()
    renderForm()
    await user.type(screen.getByLabelText('Activity title'), 'Lunch')
    await user.click(screen.getByRole('button', { name: 'Cancel' }))
    await user.click(await screen.findByRole('button', { name: 'Stay' }))
    await user.click(screen.getByRole('button', { name: 'Back to trip' }))
    await user.click(await screen.findByRole('button', { name: 'Leave' }))
    expect(await screen.findByText('Trip detail')).toBeInTheDocument()
  })

  it('rejects an end time before the start time', async () => {
    const user = userEvent.setup()
    renderForm()
    await user.type(screen.getByLabelText('Activity title'), 'Lunch')
    await user.type(screen.getByLabelText('Start'), '14:00')
    await user.type(screen.getByLabelText('End'), '13:00')
    await user.click(screen.getByRole('button', { name: 'Save activity' }))
    expect(screen.getByText('End time must be at or after start time.')).toBeVisible()
    expect(itineraryItemService.create).not.toHaveBeenCalled()
  })
})
