import { PENDING_INVITATION_TOKEN } from '../../utils/invitation'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { useState } from 'react'
import { I18nProvider } from '../../i18n/I18nProvider'
import { MemoryRouter, Route, Routes, useLocation } from 'react-router-dom'
import { beforeEach, describe, expect, it, vi } from 'vitest'

import GuestRoute from '../../components/common/GuestRoute'
import { AuthContext } from '../../contexts/auth-context'
import Login from './Login'

const mocks = vi.hoisted(() => ({
  googleClientId: 'google-client-id',
  googleLogin: vi.fn(),
  login: vi.fn(),
}))

vi.mock('../../components/common/GoogleIdentityButton', () => ({
  default: ({ onCredential }) => <button onClick={() => onCredential('google-token')}>Google</button>,
}))

vi.mock('../../hooks/useRegisterStatus', () => ({
  default: () => ({ enabled: true }),
}))

vi.mock('../../utils/runtimeConfig', () => ({
  getGoogleClientId: () => mocks.googleClientId,
}))

const LoginRoutes = () => {
  const [isAuthenticated, setAuthenticated] = useState(false)
  const location = useLocation()
  const authenticate = async (method, credentials) => {
    const ok = await method(credentials)
    setAuthenticated(ok)
    return ok
  }
  const auth = {
    isAuthenticated,
    login: (credentials) => authenticate(mocks.login, credentials),
    googleLogin: (credential) => authenticate(mocks.googleLogin, credential),
  }

  return (
    <AuthContext.Provider value={auth}>
      <Routes>
        <Route element={<GuestRoute />}>
          <Route path="/login" element={<Login />} />
        </Route>
        <Route path="/trips" element={<output>{location.pathname}</output>} />
        <Route path="/invitations/accept" element={<output>{location.pathname}{location.search}</output>} />
      </Routes>
    </AuthContext.Provider>
  )
}

const renderLogin = () => render(
  <I18nProvider><MemoryRouter initialEntries={['/login']}><LoginRoutes /></MemoryRouter></I18nProvider>,
)

describe('Login', () => {
  beforeEach(() => {
    vi.stubGlobal('localStorage', { getItem: () => 'id', setItem: vi.fn() })
    sessionStorage.clear()
    mocks.googleClientId = 'google-client-id'
    mocks.googleLogin.mockReset()
    mocks.googleLogin.mockResolvedValue(true)
    mocks.login.mockResolvedValue(true)
  })

  it('allows login with Google credential', async () => {
    const user = userEvent.setup()
    renderLogin()

    await user.click(screen.getByRole('button', { name: /^google$/i }))

    expect(mocks.googleLogin).toHaveBeenCalledWith('google-token')
    expect(await screen.findByText('/trips')).toBeVisible()
  })

  it.each(['password', 'Google'])('returns to a pending invitation after %s sign-in', async (method) => {
    sessionStorage.setItem(PENDING_INVITATION_TOKEN, 'invite_123')
    const user = userEvent.setup()
    renderLogin()

    if (method === 'password') {
      await user.type(screen.getByLabelText(/email atau username/i), 'friend@example.com')
      await user.type(screen.getByPlaceholderText('Masukkan password'), 'password')
      await user.click(screen.getByRole('button', { name: 'Masuk' }))
    } else {
      await user.click(screen.getByRole('button', { name: /^google$/i }))
    }

    expect(await screen.findByText('/invitations/accept?token=invite_123')).toBeVisible()
    expect(sessionStorage.getItem(PENDING_INVITATION_TOKEN)).toBe('invite_123')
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
