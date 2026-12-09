import { fireEvent, render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'
import { describe, expect, it, vi } from 'vitest'
import en from '../../i18n/en'
import Profile from './Profile'
import Sessions from './Sessions'

const t = (key) => en[key] || key
const setLanguage = vi.fn()
vi.mock('../../i18n/useT', () => ({ useT: () => ({ t, language: 'en', setLanguage }) }))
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
  it('lets the user change language from account settings', async () => {
    const user = userEvent.setup()
    renderPage(<Profile />)
    const group = screen.getByRole('group', { name: 'Language' })
    expect(group.tagName).toBe('FIELDSET')
    expect(within(group).getByRole('button', { name: 'EN' })).toHaveAttribute('aria-pressed', 'true')
    await user.click(within(group).getByRole('button', { name: 'ID' }))
    expect(setLanguage).toHaveBeenCalledWith('id')
  })
  it('asks for confirmation before signing out', async () => {
    const user = userEvent.setup()
    logout.mockClear()
    renderPage(<Profile />)
    const trigger = screen.getByRole('button', { name: /sign out/i })
    await user.click(trigger)
    const dialog = screen.getByRole('dialog', { name: 'Sign out?' })
    const cancel = within(dialog).getByRole('button', { name: 'Cancel' })
    expect(dialog.tagName).toBe('DIALOG')
    expect(cancel).toHaveFocus()
    const confirm = within(dialog).getByRole('button', { name: 'Sign out' })
    await user.tab({ shift: true })
    expect(confirm).toHaveFocus()
    await user.tab()
    expect(cancel).toHaveFocus()
    expect(logout).not.toHaveBeenCalled()
    await user.click(cancel)
    expect(trigger).toHaveFocus()
    expect(logout).not.toHaveBeenCalled()
    await user.click(trigger)
    fireEvent(screen.getByRole('dialog'), new Event('cancel', { cancelable: true }))
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
    expect(trigger).toHaveFocus()
    await user.click(screen.getByRole('button', { name: /sign out/i }))
    await user.click(within(screen.getByRole('dialog')).getByRole('button', { name: 'Sign out' }))
    expect(logout).toHaveBeenCalledTimes(1)
  })
  it('identifies the current session', async () => {
    renderPage(<Sessions />)
    expect(await screen.findByText('Current session')).toHaveClass('account-session-badge')
  })
})
