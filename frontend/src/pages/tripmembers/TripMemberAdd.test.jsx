import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { I18nProvider } from '../../i18n/I18nProvider'
import { beforeEach, describe, expect, it, vi } from 'vitest'

import useTripAccess from '../../hooks/useTripAccess'
import invitationService from '../../services/invitationService'
import TripMemberAdd from './TripMemberAdd'

vi.mock('../../hooks/useTripAccess')
vi.mock('../../services/invitationService')

const renderPage = () => render(
  <I18nProvider><MemoryRouter initialEntries={['/trips/trip-1/members/add']}>
    <Routes>
      <Route path="/trips/:tripId/members/add" element={<TripMemberAdd />} />
    </Routes>
  </MemoryRouter></I18nProvider>,
)

const submitInvitation = async () => {
  useTripAccess.mockReturnValue({ allowed: true, loading: false })
  renderPage()
  const user = userEvent.setup()
  await user.type(screen.getByLabelText('Email penerima'), 'friend@example.com')
  await user.selectOptions(screen.getByLabelText('Peran'), 'editor')
  await user.click(screen.getByRole('button', { name: 'Kirim undangan' }))
}

describe('TripMemberAdd', () => {
  beforeEach(() => {
    vi.stubGlobal('localStorage', { getItem: () => 'id', setItem: () => {} })
    vi.clearAllMocks()
  })

  it('blocks member form when current user cannot manage members', () => {
    useTripAccess.mockReturnValue({
      allowed: false,
      error: '',
      loading: false,
    })

    renderPage()

    expect(screen.getByText('Akses ditolak')).toBeInTheDocument()
    expect(screen.queryByLabelText('Email penerima')).not.toBeInTheDocument()
  })

  it('shows member form when current user can manage members', () => {
    useTripAccess.mockReturnValue({
      allowed: true,
      error: '',
      loading: false,
    })

    renderPage()

    expect(screen.getByLabelText('Email penerima')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Kirim undangan' })).toBeInTheDocument()
  })

  it('explains viewer and editor roles before submit', () => {
    useTripAccess.mockReturnValue({
      allowed: true,
      error: '',
      loading: false,
    })

    renderPage()

    expect(screen.getByText(/viewer bisa melihat itinerary tanpa mengubah data/i)).toBeInTheDocument()
    expect(screen.getByText(/editor bisa mengubah trip, hari, dan aktivitas/i)).toBeInTheDocument()
  })

  it('sends the chosen role and confirms the recipient', async () => {
    invitationService.create.mockResolvedValueOnce({ data: { data: { email: 'friend@example.com' } } })
    await submitInvitation()

    expect(invitationService.create).toHaveBeenCalledWith('trip-1', { email: 'friend@example.com', role: 'editor' })
    expect(await screen.findByText('Undangan telah dikirim ke friend@example.com.')).toBeVisible()
    expect(screen.getByRole('link', { name: 'Kembali ke trip' })).toHaveAttribute('href', '/trips/trip-1')
  })

  it.each([
    [409, 'Member sudah ada di trip ini.'],
    [429, 'Terlalu banyak undangan. Tunggu sebelum mengirim undangan lagi.'],
    [502, 'Email undangan gagal dikirim. Coba lagi.'],
    [503, 'Layanan email undangan sedang tidak tersedia. Coba lagi nanti.'],
  ])('shows a friendly message for status %s', async (status, message) => {
    invitationService.create.mockRejectedValueOnce({ response: { status, data: { error: 'API error' } } })
    await submitInvitation()

    expect(await screen.findByText(message)).toBeVisible()
    expect(screen.getByLabelText('Email penerima')).toHaveValue('friend@example.com')
  })
})
