import { render, screen, fireEvent } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { describe, it, expect, vi } from 'vitest'
import DayTimeline from './DayTimeline'

vi.mock('../../i18n/useT', () => ({ useT: () => ({ t: (key) => key, locale: 'en-US' }) }))

describe('day tickets', () => {
  it('opens today by default and toggles its accessible header', () => {
    const today = new Date().toLocaleDateString('en-CA')
    render(<MemoryRouter><DayTimeline days={[{ id: '1', day_number: 1, date: '2000-01-01', items: [] }, { id: '2', day_number: 2, date: today, items: [] }]} /></MemoryRouter>)
    const buttons = screen.getAllByRole('button', { expanded: true })
    expect(buttons).toHaveLength(1)
    expect(buttons[0]).toHaveAttribute('aria-controls', 'day-2')
    fireEvent.click(buttons[0])
    expect(buttons[0]).toHaveAttribute('aria-expanded', 'false')
  })
})

 it('places today before a collapsed past-days disclosure and shows countdowns', () => {
  const date = (offset) => { const d = new Date(); d.setDate(d.getDate() + offset); return d.toLocaleDateString('en-CA') }
  render(<MemoryRouter><DayTimeline days={[{ id: 'past', day_number: 1, date: date(-1) }, { id: 'today', day_number: 2, date: date(0) }, { id: 'future', day_number: 3, date: date(2) }]} /></MemoryRouter>)
  const today = screen.getByRole('button', { expanded: true })
  const past = screen.getByRole('button', { name: /pastDays/ })
  expect(today).toHaveAttribute('aria-controls', 'day-today')
  expect(today.compareDocumentPosition(past) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy()
  expect(past).toHaveAttribute('aria-expanded', 'false')
  expect(screen.getByText('today')).toBeInTheDocument()
  expect(screen.getByText('countdownPrefix-2')).toBeInTheDocument()
  fireEvent.click(past)
  expect(screen.getByText('done')).toBeInTheDocument()
 })
