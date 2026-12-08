import { render, screen, fireEvent } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { describe, it, expect, vi } from 'vitest'
import DayTimeline from './DayTimeline'

vi.mock('../../i18n/useT', () => ({ useT: () => ({ t: (key) => key, locale: 'en-US' }) }))
const date = (offset) => { const d = new Date(); d.setDate(d.getDate() + offset); return d.toLocaleDateString('en-CA') }
const renderDays = () => render(<MemoryRouter><DayTimeline days={[{ id: 'past', day_number: 1, date: date(-1) }, { id: 'today', day_number: 2, date: date(0) }, { id: 'future', day_number: 3, date: date(2) }]} /></MemoryRouter>)

describe('day pages', () => {
  it('opens on today and exposes every day as a tab', () => {
    renderDays()
    expect(screen.getAllByRole('tab')).toHaveLength(3)
    expect(screen.getByRole('tab', { selected: true })).toHaveAttribute('aria-controls', 'day-today')
    expect(screen.getByRole('tabpanel')).toHaveAttribute('id', 'day-today')
  })
  it('flips pages with the arrow keys and labels each day state', () => {
    renderDays()
    const today = screen.getByRole('tab', { selected: true })
    fireEvent.keyDown(today, { key: 'ArrowRight' })
    expect(screen.getByRole('tab', { selected: true })).toHaveAttribute('aria-controls', 'day-future')
    expect(screen.getByText(/countdownPrefix-2/)).toBeInTheDocument()
    fireEvent.keyDown(screen.getByRole('tab', { selected: true }), { key: 'Home' })
    expect(screen.getByText('done')).toBeInTheDocument()
  })
})
