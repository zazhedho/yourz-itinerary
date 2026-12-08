import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'
import { describe, expect, it, vi } from 'vitest'
import en from '../../i18n/en'
import Profile from './Profile'
import Sessions from './Sessions'

const t = (key) => en[key] || key
vi.mock('../../i18n/useT', () => ({ useT: () => ({ t }) }))
const logout = vi.fn()
const updateUser = vi.fn()
vi.mock('../../hooks/useAuth', () => ({ useAuth: () => ({ user: { name: 'Ari', email: 'ari@example.com' }, logout, updateUser }) }))
vi.mock('../../services/accountService', () => ({ default: { updateProfile: vi.fn().mockResolvedValue({}) } }))
vi.mock('../../services/sessionService', () => ({ default: { getActiveSessions: vi.fn().mockResolvedValue({ data: { data: { sessions: [{ session_id: '1', device_info: 'Phone', is_current_session: true }] } } }) } }))
const renderPage = (page) => render(<MemoryRouter>{page}</MemoryRouter>)
describe('account', () => {
  it('saves profile in place without logging out', async () => {
    const user = userEvent.setup()
    renderPage(<Profile />)
    const name = screen.getByLabelText(/full name/i)
    await user.clear(name)
    await user.type(name, 'Ariana')
    await user.click(screen.getByRole('button', { name: /save changes/i }))
    expect(await screen.findByText('Saved')).toBeInTheDocument()
    expect(updateUser).toHaveBeenCalledWith(expect.objectContaining({ name: 'Ariana' }))
    expect(logout).not.toHaveBeenCalled()
  })
  it('identifies the current session', async () => {
    renderPage(<Sessions />)
    expect(await screen.findByText('Current session')).toHaveClass('account-session-badge')
  })
})
