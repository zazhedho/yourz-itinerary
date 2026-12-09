import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'
import { describe, expect, it, vi } from 'vitest'
import id from '../../i18n/id'
import DayTimeline from './DayTimeline'
import itineraryItemService from '../../services/itineraryItemService'

vi.mock('../../i18n/useT', () => ({ useT: () => ({ t: (key) => id[key] || key, locale: 'id-ID' }) }))
const days = [{ id: 'day-1', day_number: 1, title: 'Jakarta', date: '2026-06-26', items: [{ id: 'item-1', title: 'Monas', start_time: '09:00', description: 'Bawa payung', latitude: -6.1, longitude: 106.8 }] }]
const renderTimeline = (props = {}) => render(<MemoryRouter><DayTimeline days={days} {...props} /></MemoryRouter>)

describe('DayTimeline', () => {
  it('opens day options without changing the page', async () => {
    const user = userEvent.setup()
    renderTimeline()
    await user.click(screen.getByRole('button', { name: /opsi hari/i }))
    expect(screen.getByRole('link', { name: /edit hari/i })).toBeInTheDocument()
    expect(screen.getByText('Monas')).toBeInTheDocument()
  })
  it('closes the options menu with Escape and returns focus to its trigger', async () => {
    const user = userEvent.setup()
    renderTimeline()
    const trigger = screen.getByRole('button', { name: /opsi hari/i })
    await user.click(trigger)
    expect(screen.getByRole('link', { name: /edit hari/i })).toBeInTheDocument()
    await user.keyboard('{Escape}')
    expect(screen.queryByRole('link', { name: /edit hari/i })).not.toBeInTheDocument()
    expect(trigger).toHaveFocus()
  })
  it('closes the options menu when clicking outside but keeps it open for clicks inside', async () => {
    const user = userEvent.setup()
    renderTimeline()
    await user.click(screen.getByRole('button', { name: /opsi hari/i }))
    await user.click(screen.getByRole('button', { name: /hapus hari/i }).parentElement)
    expect(screen.getByRole('link', { name: /edit hari/i })).toBeInTheDocument()
    await user.click(screen.getByText('Bawa payung'))
    expect(screen.queryByRole('link', { name: /edit hari/i })).not.toBeInTheDocument()
  })
  it('switches directly between the day and activity menus', async () => {
    const user = userEvent.setup()
    renderTimeline()
    await user.click(screen.getByRole('button', { name: /opsi hari/i }))
    await user.click(screen.getByRole('button', { name: /opsi aktivitas/i }))
    expect(screen.queryByRole('link', { name: /edit hari/i })).not.toBeInTheDocument()
    expect(screen.getByRole('link', { name: /edit aktivitas/i })).toBeInTheDocument()
  })
  it('hides all mutation actions for viewers', () => {
    renderTimeline({ canEdit: false })
    expect(screen.queryByRole('button', { name: /opsi hari|opsi aktivitas/i })).not.toBeInTheDocument()
    expect(screen.queryByRole('link', { name: /tambah aktivitas/i })).not.toBeInTheDocument()
    expect(screen.getByText('Bawa payung')).toBeInTheDocument()
  })
  it('requests weather once for the open day', () => {
    const onDayExpanded = vi.fn()
    const { rerender } = renderTimeline({ onDayExpanded })
    rerender(<MemoryRouter><DayTimeline days={days} onDayExpanded={onDayExpanded} /></MemoryRouter>)
    expect(onDayExpanded).toHaveBeenCalledTimes(1)
  })
  it.each([['out_of_range', 'Prakiraan cuaca hanya tersedia untuk 10 hari ke depan.'], ['past_date', 'Prakiraan cuaca untuk tanggal ini sudah tidak tersedia.'], ['limit_reached', 'Prakiraan cuaca sedang tidak tersedia.']])('shows %s weather state', (status, copy) => {
    renderTimeline({ weatherByDay: { 'day-1': { data: { status } } } })
    expect(screen.getByText(copy)).toBeInTheDocument()
  })
  it('shows weather on the activity', () => {
    renderTimeline({ weatherByDay: { 'day-1': { data: { items: [{ item_id: 'item-1', status: 'available', condition_description: 'Berawan', min_temperature_c: 24, max_temperature_c: 31, precipitation_probability: 40 }] } } } })
    expect(screen.getByRole('button', { name: /lihat detail cuaca/i })).toBeInTheDocument()
    expect(screen.getByText('Hujan 40%')).toBeInTheDocument()
  })
})

vi.mock('../../services/itineraryItemService', () => ({ default: { reorder: vi.fn().mockResolvedValue({}) } }))

it('moves activities in both directions and announces the saved position', async () => {
  const user = userEvent.setup()
  const twoDays = [{ ...days[0], items: [...days[0].items, { id: 'item-2', title: 'Museum' }] }]
  render(<MemoryRouter><DayTimeline days={twoDays} /></MemoryRouter>)
  await user.click(screen.getByRole('button', { name: /naikkan museum/i }))
  expect(await screen.findByText(/museum.*1.*2/i)).toHaveAttribute('aria-live', 'polite')
  expect(itineraryItemService.reorder).toHaveBeenCalledWith('day-1', ['item-2', 'item-1'])
  await user.click(screen.getByRole('button', { name: /turunkan museum/i }))
  expect(await screen.findByText(/museum.*2.*2/i)).toHaveAttribute('aria-live', 'polite')
  expect(itineraryItemService.reorder).toHaveBeenLastCalledWith('day-1', ['item-1', 'item-2'])
})

it('renders a day without an items list', () => {
  render(<MemoryRouter><DayTimeline days={[{ id: 'empty', day_number: 1 }]} /></MemoryRouter>)
  expect(screen.getByText(id.emptyActivities)).toBeInTheDocument()
})
