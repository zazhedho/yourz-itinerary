import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { I18nProvider } from '../../i18n/I18nProvider'
import { MemoryRouter } from 'react-router-dom'
import { beforeEach, describe, expect, it, vi } from 'vitest'

import Login from './Login'

const mocks = vi.hoisted(() => ({
  googleClientId: 'google-client-id',
  googleLogin: vi.fn(),
}))

vi.mock('../../components/common/GoogleIdentityButton', () => ({
  default: ({ onCredential }) => <button onClick={() => onCredential('google-token')}>Google</button>,
}))

vi.mock('../../hooks/useAuth', () => ({
  useAuth: () => ({
    error: '',
    googleLogin: mocks.googleLogin,
    login: vi.fn(),
  }),
}))

vi.mock('../../hooks/useRegisterStatus', () => ({
  default: () => ({ enabled: true }),
}))

vi.mock('../../utils/runtimeConfig', () => ({
  getGoogleClientId: () => mocks.googleClientId,
}))

const renderLogin = () => render(<Login />, { wrapper: ({ children }) => <I18nProvider><MemoryRouter>{children}</MemoryRouter></I18nProvider> })

describe('Login', () => {
  beforeEach(() => {
    vi.stubGlobal('localStorage', { getItem: () => 'id', setItem: vi.fn() })
    mocks.googleClientId = 'google-client-id'
    mocks.googleLogin.mockReset()
    mocks.googleLogin.mockResolvedValue(true)
  })

  it('allows login with Google credential', async () => {
    const user = userEvent.setup()
    renderLogin()

    await user.click(screen.getByRole('button', { name: /^google$/i }))

    expect(mocks.googleLogin).toHaveBeenCalledWith('google-token')
  })

  it('hides Google login when Google client id is not configured', () => {
    mocks.googleClientId = ''
    renderLogin()

    expect(screen.queryByRole('button', { name: /^google$/i })).not.toBeInTheDocument()
  })

  it('does not allow whitespace in identifier', async () => {
    const user = userEvent.setup()
    renderLogin()

    const identifier = screen.getByLabelText(/email atau username/i)
    await user.type(identifier, ' zaqi @example.com ')

    expect(identifier).toHaveValue('zaqi@example.com')
  })
})

it('switches language and exposes the password toggle to keyboard users', async () => {
  const user = userEvent.setup()
  renderLogin()
  await user.click(screen.getByRole('button', { name: 'EN' }))
  expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('Plan trips together.')
  const toggle = screen.getByRole('button', { name: 'Show password' })
  expect(toggle).toHaveAttribute('aria-pressed', 'false')
  await user.click(toggle)
  expect(screen.getByRole('button', { name: 'Hide password' })).toHaveAttribute('aria-pressed', 'true')
})
