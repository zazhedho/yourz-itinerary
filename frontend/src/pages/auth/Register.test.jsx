import { PENDING_INVITATION_TOKEN } from '../../utils/invitation'
import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { I18nProvider } from '../../i18n/I18nProvider'
import { MemoryRouter, Route, Routes, useLocation } from 'react-router-dom'
import { beforeEach, describe, expect, it, vi } from 'vitest'

import authService from '../../services/authService'
import Register from './Register'

const mocks = vi.hoisted(() => ({
  googleClientId: 'google-client-id',
  googleLogin: vi.fn(),
}))

vi.mock('../../components/common/GoogleIdentityButton', () => ({
  default: ({ onCredential }) => <button onClick={() => onCredential('google-token')}>Google</button>,
}))

vi.mock('../../hooks/useAuth', () => ({
  useAuth: () => ({
    googleLogin: mocks.googleLogin,
  }),
}))

vi.mock('../../utils/runtimeConfig', () => ({
  getGoogleClientId: () => mocks.googleClientId,
}))

vi.mock('../../services/authService', () => ({
  default: {
    getRegisterStatus: vi.fn(),
    sendRegisterOTP: vi.fn(),
    register: vi.fn(),
  },
}))

const Destination = () => {
  const { pathname, search } = useLocation()
  return <output>{pathname}{search}</output>
}

const renderRegister = () => render(
  <I18nProvider>
    <MemoryRouter initialEntries={['/register']}>
      <Routes>
        <Route path="/register" element={<Register />} />
        <Route path="/login" element={<Destination />} />
        <Route path="/invitations/accept" element={<Destination />} />
      </Routes>
    </MemoryRouter>
  </I18nProvider>,
)

describe('Register', () => {
  beforeEach(() => {
    vi.stubGlobal('localStorage', { getItem: () => 'id', setItem: vi.fn() })
    vi.clearAllMocks()
    sessionStorage.clear()
    mocks.googleClientId = 'google-client-id'
    mocks.googleLogin.mockResolvedValue(true)
    authService.getRegisterStatus.mockResolvedValue({
      data: { data: { enabled: true, otp_enabled: true, otp_cooldown: 60 } },
    })
    authService.sendRegisterOTP.mockResolvedValue({ data: { data: {} } })
    authService.register.mockResolvedValue({ data: { data: {} } })
  })

  it('allows retry when registration status cannot be checked', async () => {
    authService.getRegisterStatus.mockRejectedValueOnce(new Error('offline'))
    const user = userEvent.setup()
    renderRegister()

    expect(await screen.findByRole('heading', { name: /gagal mengecek status registrasi/i })).toBeInTheDocument()
    expect(screen.queryByText(/registrasi sedang ditutup/i)).not.toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: /coba lagi/i }))
    expect(await screen.findByLabelText(/nama/i)).toBeInTheDocument()
  })

  it('shows OTP only after requesting it when register OTP is enabled', async () => {
    const user = userEvent.setup()
    renderRegister()

    await screen.findByLabelText(/nama/i)
    expect(screen.queryByLabelText(/kode otp/i)).not.toBeInTheDocument()

    await user.type(screen.getByLabelText(/nama/i), 'Zaqi')
    await user.type(screen.getByLabelText(/email/i), 'zaqi@example.com')
    await user.type(screen.getByLabelText(/nomor hp/i), '628123456789')
    await user.type(screen.getByLabelText(/^kata sandi$/i), 'Password123!')
    await user.type(screen.getByLabelText(/konfirmasi password/i), 'Password123!')
    await user.click(screen.getByRole('button', { name: /^daftar$/i }))

    await waitFor(() => expect(authService.sendRegisterOTP).toHaveBeenCalledWith({
      email: 'zaqi@example.com',
      phone: '628123456789',
    }))
    expect(authService.register).not.toHaveBeenCalled()
    expect(await screen.findByLabelText(/kode otp/i)).toBeInTheDocument()
  })

  it('keeps OTP input numeric and limited to six digits', async () => {
    const user = userEvent.setup()
    sessionStorage.setItem('register_otp_step', 'true')
    sessionStorage.setItem('register_form', JSON.stringify({
      name: 'Zaqi',
      email: 'zaqi@example.com',
      phone: '628123456789',
      password: 'Password123!',
      confirm_password: 'Password123!',
      otp_code: '',
    }))

    renderRegister()

    const otpInput = await screen.findByLabelText(/kode otp/i)
    await user.type(otpInput, '12ab345678')

    expect(otpInput).toHaveValue('123456')
  })

  it('returns to the invitation after successful OTP registration', async () => {
    sessionStorage.setItem(PENDING_INVITATION_TOKEN, 'invite_123')
    sessionStorage.setItem('register_otp_step', 'true')
    const credentials = {
      name: 'Ari',
      email: 'ari@example.com',
      phone: '628123456789',
      password: 'Password123!',
      otp_code: '123456',
    }
    sessionStorage.setItem('register_form', JSON.stringify({ ...credentials, confirm_password: credentials.password }))
    const user = userEvent.setup()
    renderRegister()

    await user.click(await screen.findByRole('button', { name: 'Verifikasi dan daftar' }))

    expect(authService.register).toHaveBeenCalledWith(credentials)
    expect(await screen.findByText('/invitations/accept?token=invite_123')).toBeVisible()
    expect(sessionStorage.getItem(PENDING_INVITATION_TOKEN)).toBe('invite_123')
  })

  it('normalizes whitespace in registration fields', async () => {
    const user = userEvent.setup()
    renderRegister()

    const name = await screen.findByLabelText(/nama/i)
    const email = screen.getByLabelText(/email/i)
    const phone = screen.getByLabelText(/nomor hp/i)
    await user.type(name, '  Zaqi   Akhana  ')
    await user.type(email, ' zaqi @example.com ')
    await user.type(phone, ' 628 123 456 ')

    expect(name).toHaveValue('Zaqi Akhana')
    expect(email).toHaveValue('zaqi@example.com')
    expect(phone).toHaveValue('628123456')
  })

  it('blocks OTP request when password requirements are not met', async () => {
    const user = userEvent.setup()
    renderRegister()

    await screen.findByLabelText(/nama/i)
    await user.type(screen.getByLabelText(/nama/i), 'Zaqi')
    await user.type(screen.getByLabelText(/email/i), 'zaqi@example.com')
    await user.type(screen.getByLabelText(/nomor hp/i), '628123456789')
    await user.type(screen.getByLabelText(/^kata sandi$/i), 'password123')
    await user.type(screen.getByLabelText(/konfirmasi password/i), 'password123')
    await user.click(screen.getByRole('button', { name: /^daftar$/i }))

    expect(await screen.findByText(/password belum memenuhi/i)).toBeInTheDocument()
    expect(authService.sendRegisterOTP).not.toHaveBeenCalled()
  })

  it('allows registration with Google credential', async () => {
    const user = userEvent.setup()
    renderRegister()

    await screen.findByLabelText(/nama/i)
    await user.click(screen.getByRole('button', { name: /^google$/i }))

    expect(mocks.googleLogin).toHaveBeenCalledWith('google-token')
  })

  it('hides Google registration when Google client id is not configured', async () => {
    mocks.googleClientId = ''
    renderRegister()

    await screen.findByLabelText(/nama/i)
    expect(screen.queryByRole('button', { name: /^google$/i })).not.toBeInTheDocument()
  })

  it('reports failed OTP recovery while keeping the registration details', async () => {
    authService.getRegisterStatus.mockResolvedValue({ data: { data: { enabled: true, otp_enabled: false } } })
    authService.register.mockRejectedValue({
      response: { data: { error: { message: 'otp_code is required' } } },
    })
    authService.sendRegisterOTP.mockRejectedValue(new Error('offline'))
    sessionStorage.setItem('register_form', JSON.stringify({
      name: 'Zaqi', email: 'zaqi@example.com', phone: '628123456789',
      password: 'Password123!', confirm_password: 'Password123!', otp_code: '',
    }))
    const user = userEvent.setup()
    renderRegister()

    await user.click(await screen.findByRole('button', { name: /^daftar$/i }))
    expect(await screen.findByText('Gagal mengirim OTP')).toBeVisible()
    expect(screen.getByLabelText(/nama/i)).toHaveValue('Zaqi')
    expect(screen.queryByLabelText(/kode otp/i)).not.toBeInTheDocument()
    expect(screen.getByRole('button', { name: /^daftar$/i })).toBeEnabled()
  })

  it('moves to OTP step when backend requires otp_code despite stale status', async () => {
    const user = userEvent.setup()
    authService.getRegisterStatus.mockResolvedValue({
      data: { data: { enabled: true, otp_enabled: false, otp_cooldown: 60 } },
    })
    authService.register.mockRejectedValue({
      response: {
        data: {
          error: { message: 'otp_code is required' },
        },
      },
    })

    renderRegister()

    await screen.findByLabelText(/nama/i)
    await user.type(screen.getByLabelText(/nama/i), 'Zaqi')
    await user.type(screen.getByLabelText(/email/i), 'zaqi@example.com')
    await user.type(screen.getByLabelText(/nomor hp/i), '628123456789')
    await user.type(screen.getByLabelText(/^kata sandi$/i), 'Password123!')
    await user.type(screen.getByLabelText(/konfirmasi password/i), 'Password123!')
    await user.click(screen.getByRole('button', { name: /^daftar$/i }))

    await waitFor(() => expect(authService.sendRegisterOTP).toHaveBeenCalledWith({
      email: 'zaqi@example.com',
      phone: '628123456789',
    }))
    expect(await screen.findByLabelText(/kode otp/i)).toBeInTheDocument()
  })
})
