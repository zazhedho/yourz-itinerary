import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { createMemoryRouter, RouterProvider } from 'react-router-dom'
import { I18nProvider } from '../../i18n/I18nProvider'
import { beforeEach, describe, expect, it, vi } from 'vitest'

import { AuthContext } from '../../contexts/auth-context'
import tripService from '../../services/tripService'
import TripForm from './TripForm'

vi.mock('../../services/tripService', () => ({
  default: {
    create: vi.fn(),
    update: vi.fn(),
    getById: vi.fn(),
  },
}))

const authValue = {
  user: { id: 'user-1' },
  loading: false,
  isAuthenticated: true,
}

const renderTripForm = () => {
  vi.stubGlobal('localStorage', { getItem: () => 'id', setItem: () => {} })
  const router = createMemoryRouter([{ path: '/', element: <TripForm /> }, { path: '/trips', element: <p>Trip list</p> }])
  return render(<I18nProvider><AuthContext.Provider value={authValue}><RouterProvider router={router} /></AuthContext.Provider></I18nProvider>)
}

describe('TripForm', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    tripService.create.mockResolvedValue({ data: { data: { id: 'trip-1' } } })
  })

  it('prevents end date from being earlier than start date', async () => {
    const user = userEvent.setup()
    renderTripForm()

    const startDate = screen.getByLabelText(/mulai/i)
    const endDate = screen.getByLabelText(/selesai/i)

    await user.type(screen.getByLabelText(/judul trip/i), 'Bali Trip')
    await user.type(startDate, '2026-07-10')

    expect(endDate).toHaveAttribute('min', '2026-07-10')

    await user.type(endDate, '2026-07-09')
    await user.click(screen.getByRole('button', { name: /simpan trip/i }))

    expect(tripService.create).not.toHaveBeenCalled()
  })

  it('asks before canceling changes and allows leaving', async () => {
    const user = userEvent.setup()
    renderTripForm()
    await user.type(screen.getByLabelText(/judul trip/i), 'Bali')
    await user.click(screen.getByRole('button', { name: 'Batal' }))
    await user.click(await screen.findByRole('button', { name: 'Tetap di sini' }))
    await user.click(screen.getByRole('button', { name: /kembali ke daftar trip/i }))
    await user.click(await screen.findByRole('button', { name: 'Keluar' }))
    expect(await screen.findByText('Trip list')).toBeInTheDocument()
  })

  it('moves end date forward when start date passes existing end date', async () => {
    const user = userEvent.setup()
    renderTripForm()

    const startDate = screen.getByLabelText(/mulai/i)
    const endDate = screen.getByLabelText(/selesai/i)

    await user.type(endDate, '2026-07-09')
    await user.type(startDate, '2026-07-10')

    await waitFor(() => expect(endDate).toHaveValue('2026-07-10'))
  })
})
