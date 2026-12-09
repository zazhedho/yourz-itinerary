import { PENDING_INVITATION_TOKEN } from '../../utils/invitation'
import { act, render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { Link, MemoryRouter, Route, Routes } from 'react-router-dom'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import { I18nProvider } from '../../i18n/I18nProvider'
import { useAuth } from '../../hooks/useAuth'
import invitationService from '../../services/invitationService'
import AcceptInvitation from './AcceptInvitation'

vi.mock('../../hooks/useAuth')
vi.mock('../../services/invitationService')

const token = 'invite_123'
const preview = {
  trip_title: 'Japan trip',
  inviter_name: 'Ari',
  role: 'editor',
  email_hint: 'a***@example.com',
  expired: false,
}
const envelope = (data) => ({ data: { data } })
const renderPage = (url = `/invitations/accept?token=${token}`) => render(
  <I18nProvider>
    <MemoryRouter initialEntries={[url]}>
      <Routes>
        <Route path="/invitations/accept" element={<><AcceptInvitation /><Link to="/elsewhere">Leave invitation</Link></>} />
        <Route path="/login" element={<p>Sign-in page</p>} />
        <Route path="/register" element={<p>Sign-up page</p>} />
        <Route path="/trips/trip-1" element={<p>Joined trip</p>} />
        <Route path="/elsewhere" element={<p>Another page</p>} />
      </Routes>
    </MemoryRouter>
  </I18nProvider>,
)

beforeEach(() => {
  vi.stubGlobal('localStorage', { getItem: () => 'en', setItem: vi.fn() })
  vi.clearAllMocks()
  sessionStorage.clear()
  useAuth.mockReturnValue({ booting: false, isAuthenticated: false })
  invitationService.preview.mockResolvedValue(envelope(preview))
})

afterEach(() => vi.unstubAllGlobals())

describe('AcceptInvitation', () => {
  it('shows loading while fetching the preview', () => {
    invitationService.preview.mockImplementationOnce(() => new Promise(() => {}))
    renderPage()

    expect(screen.getByRole('status')).toHaveTextContent('Loading invitation…')
    expect(invitationService.preview).toHaveBeenCalledWith(token)
  })

  it('shows a generic invalid state for a missing token without requesting a preview', () => {
    renderPage('/invitations/accept')

    expect(screen.getByText('This invitation link is no longer valid.')).toBeVisible()
    expect(invitationService.preview).not.toHaveBeenCalled()
  })

  it('shows a generic invalid state for a preview 404', async () => {
    invitationService.preview.mockRejectedValueOnce({ response: { status: 404, data: { error: 'Internal reason' } } })
    renderPage()

    expect(await screen.findByText('This invitation link is no longer valid.')).toBeVisible()
    expect(screen.queryByRole('link', { name: 'Sign up' })).not.toBeInTheDocument()
  })

  it('shows expiry instructions without offering acceptance', async () => {
    useAuth.mockReturnValue({ isAuthenticated: true })
    invitationService.preview.mockResolvedValueOnce(envelope({ ...preview, expired: true }))
    renderPage()

    expect(await screen.findByText(/ask the trip owner to resend it/i)).toBeVisible()
    expect(screen.queryByRole('button', { name: 'Accept invitation' })).not.toBeInTheDocument()
  })

  it('lets the invitee retry a failed preview request', async () => {
    invitationService.preview.mockRejectedValueOnce(new Error('offline'))
    const user = userEvent.setup()
    renderPage()

    await user.click(await screen.findByRole('button', { name: 'Try again' }))

    expect(await screen.findByRole('heading', { name: 'Japan trip' })).toBeVisible()
  })

  it.each([['Sign in', 'Sign-in page'], ['Sign up', 'Sign-up page']])(
    'shows the preview and saves the token when the invitee chooses %s',
    async (action, destination) => {
      const user = userEvent.setup()
      renderPage()

      expect(await screen.findByRole('heading', { name: 'Japan trip' })).toBeVisible()
      expect(screen.getByText('Invited by Ari')).toBeVisible()
      expect(screen.getByText('Editor')).toBeVisible()
      expect(screen.getByText('Sent to a***@example.com')).toBeVisible()
      expect(screen.getByRole('link', { name: 'Sign in' })).toBeVisible()
      expect(screen.getByRole('link', { name: 'Sign up' })).toBeVisible()
      expect(invitationService.accept).not.toHaveBeenCalled()
      await user.click(screen.getByRole('link', { name: action }))

      expect(screen.getByText(destination)).toBeVisible()
      expect(sessionStorage.getItem(PENDING_INVITATION_TOKEN)).toBe(token)
    },
  )

  it('requires an explicit acceptance, clears the stored token and opens the trip', async () => {
    useAuth.mockReturnValue({ isAuthenticated: true })
    invitationService.accept.mockResolvedValueOnce(envelope({ trip_id: 'trip-1', role: 'editor' }))
    sessionStorage.setItem(PENDING_INVITATION_TOKEN, token)
    const user = userEvent.setup()
    renderPage()

    const accept = await screen.findByRole('button', { name: 'Accept invitation' })
    expect(invitationService.accept).not.toHaveBeenCalled()
    await user.click(accept)

    expect(await screen.findByText('Joined trip')).toBeVisible()
    expect(invitationService.accept).toHaveBeenCalledWith(token)
    expect(sessionStorage.getItem(PENDING_INVITATION_TOKEN)).toBeNull()
  })

  it('clears an accepted token without redirecting after the user leaves the page', async () => {
    useAuth.mockReturnValue({ isAuthenticated: true })
    let resolveAcceptance
    invitationService.accept.mockImplementationOnce(() => new Promise((resolve) => { resolveAcceptance = resolve }))
    sessionStorage.setItem(PENDING_INVITATION_TOKEN, token)
    const user = userEvent.setup()
    renderPage()

    await user.click(await screen.findByRole('button', { name: 'Accept invitation' }))
    await user.click(screen.getByRole('link', { name: 'Leave invitation' }))
    await act(async () => resolveAcceptance(envelope({ trip_id: 'trip-1', role: 'editor' })))

    expect(screen.getByText('Another page')).toBeVisible()
    expect(sessionStorage.getItem(PENDING_INVITATION_TOKEN)).toBeNull()
  })

  it('shows the masked email on 403 and confirms sign-out so the user can switch accounts', async () => {
    const logout = vi.fn().mockResolvedValue(undefined)
    useAuth.mockReturnValue({ isAuthenticated: true, logout })
    invitationService.accept.mockRejectedValueOnce({ response: { status: 403 } })
    const user = userEvent.setup()
    renderPage()

    await user.click(await screen.findByRole('button', { name: 'Accept invitation' }))

    expect(await screen.findByText(/this invitation was sent to a\*\*\*@example\.com/i)).toBeVisible()
    await user.click(screen.getByRole('button', { name: 'Sign out' }))
    const dialog = screen.getByRole('dialog', { name: 'Sign out?' })
    expect(logout).not.toHaveBeenCalled()
    await user.click(within(dialog).getByRole('button', { name: 'Sign out' }))

    expect(logout).toHaveBeenCalledOnce()
    expect(await screen.findByText('Sign-in page')).toBeVisible()
    expect(sessionStorage.getItem(PENDING_INVITATION_TOKEN)).toBe(token)
  })

  it('explains that an unverified email must be verified without offering sign-out', async () => {
    useAuth.mockReturnValue({ isAuthenticated: true })
    invitationService.accept.mockRejectedValueOnce({ response: { status: 403, data: { message: 'Email must be VERIFIED first' } } })
    const user = userEvent.setup()
    renderPage()

    await user.click(await screen.findByRole('button', { name: 'Accept invitation' }))

    expect(await screen.findByText('Your account email must be verified first. Use an account whose email was verified through registration.')).toBeVisible()
    expect(screen.queryByRole('button', { name: 'Sign out' })).not.toBeInTheDocument()
    expect(screen.queryByText(/this invitation was sent to/i)).not.toBeInTheDocument()
  })

  it('offers sign-in again when acceptance fails after credentials are cleared', async () => {
    const logout = vi.fn().mockRejectedValue(new Error('No active session'))
    useAuth.mockReturnValue({ isAuthenticated: true, logout })
    invitationService.accept.mockImplementationOnce(async () => {
      localStorage.getItem = (key) => key === 'language' ? 'en' : null
      throw new Error('Missing refresh token')
    })
    const user = userEvent.setup()
    renderPage()

    await user.click(await screen.findByRole('button', { name: 'Accept invitation' }))
    expect(await screen.findByText('Your session expired. Sign in again to accept the invitation.')).toBeVisible()
    await user.click(screen.getByRole('button', { name: 'Sign in' }))

    expect(await screen.findByText('Sign-in page')).toBeVisible()
    expect(sessionStorage.getItem(PENDING_INVITATION_TOKEN)).toBe(token)
  })

  it.each([
    [404, 'This invitation link is no longer valid.'],
    [410, 'This invitation has expired. Ask the trip owner to resend it.'],
  ])('shows a terminal state when acceptance returns %s', async (status, message) => {
    useAuth.mockReturnValue({ isAuthenticated: true })
    invitationService.accept.mockRejectedValueOnce({ response: { status } })
    const user = userEvent.setup()
    renderPage()

    await user.click(await screen.findByRole('button', { name: 'Accept invitation' }))

    expect(await screen.findByText(message)).toBeVisible()
    expect(screen.queryByRole('button', { name: 'Accept invitation' })).not.toBeInTheDocument()
  })
})
