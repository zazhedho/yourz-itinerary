import id from '../../i18n/id'
import { fireEvent, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'

import WeatherSheet from './WeatherSheet'

const weather = {
  status: 'available',
  forecast_date: '2026-08-08',
  condition_code: 'PARTLY_CLOUDY',
  condition_description: 'Berawan sebagian',
  min_temperature_c: 24.1,
  max_temperature_c: 31.8,
  feels_like_min_c: 25,
  feels_like_max_c: 35.2,
  precipitation_probability: 40,
  humidity_percent: 78,
  wind_speed_kph: 12.4,
}

vi.mock('../../i18n/useT', () => ({ useT: () => ({ t: (key) => id[key] || key, locale: 'id-ID' }) }))

describe('WeatherSheet', () => {
  it('renders weather details with dialog semantics', () => {
    render(<WeatherSheet onClose={vi.fn()} weather={weather} />)

    const dialog = screen.getByRole('dialog', { name: 'Prakiraan cuaca' })
    expect(dialog.tagName).toBe('DIALOG')
    expect(dialog).toHaveAttribute('open')
    expect(dialog).toContainElement(document.activeElement)
    expect(screen.getByRole('heading', { name: 'Prakiraan cuaca' })).toBeInTheDocument()
    expect(screen.getByText('24–32°C')).toBeInTheDocument()
    expect(screen.getByText('Peluang hujan 40%')).toBeInTheDocument()
    expect(screen.getByText('Suhu terasa')).toBeInTheDocument()
    expect(screen.getByText('Kelembapan udara')).toBeInTheDocument()
    expect(screen.getByText('78%')).toBeInTheDocument()
    expect(screen.getByText('Sumber: Termasuk data cuaca dari Google')).toBeInTheDocument()
    expect(screen.getByText('Google Maps')).toHaveAttribute('translate', 'no')
  })

  it.each(['cancel', 'backdrop'])('dismisses via %s and restores focus', async (reason) => {
    const user = userEvent.setup()
    const onClose = vi.fn()
    const opener = document.createElement('button')
    document.body.appendChild(opener)
    opener.focus()
    const { rerender } = render(<WeatherSheet onClose={onClose} returnFocus={opener} weather={weather} />)
    const dialog = screen.getByRole('dialog')

    await user.click(screen.getByRole('heading', { name: 'Prakiraan cuaca' }))
    expect(onClose).not.toHaveBeenCalled()
    if (reason === 'cancel') fireEvent(dialog, new Event('cancel', { cancelable: true }))
    else await user.click(dialog.querySelector('.modal-backdrop-button'))

    expect(onClose).toHaveBeenCalledOnce()
    rerender(<WeatherSheet onClose={onClose} returnFocus={opener} weather={null} />)
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
    expect(opener).toHaveFocus()
    opener.remove()
  })

  it('renders hourly temperature and local scheduled time', () => {
    render(<WeatherSheet onClose={vi.fn()} weather={{
      ...weather,
      forecast_type: 'hourly',
      forecast_time: '2026-08-08T07:00:00Z',
      time_zone: 'Asia/Jakarta',
      temperature_c: 30,
      feels_like_c: 34,
    }} />)

    expect(screen.getByText('30°C')).toBeInTheDocument()
    expect(screen.getByText(/pukul 14\.00/)).toBeInTheDocument()
    expect(screen.getByText('34°C')).toBeInTheDocument()
  })
})
