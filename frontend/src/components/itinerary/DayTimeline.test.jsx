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
  it('opens day options without collapsing the ticket', async () => {
    const user = userEvent.setup()
    renderTimeline()
    await user.click(screen.getByRole('button', { name: /opsi hari/i }))
    expect(screen.getByRole('link', { name: /edit hari/i })).toBeInTheDocument()
    expect(screen.getByText('Monas')).toBeInTheDocument()
  })
  it('hides all mutation actions for viewers', () => {
    renderTimeline({ canEdit: false })
    expect(screen.queryByRole('button', { name: /opsi hari|opsi aktivitas/i })).not.toBeInTheDocument()
    expect(screen.queryByRole('link', { name: /tambah aktivitas/i })).not.toBeInTheDocument()
    expect(screen.getByText('Bawa payung')).toBeInTheDocument()
  })
  it('requests weather once for the default open day', async () => {
    const user = userEvent.setup()
    const onDayExpanded = vi.fn()
    renderTimeline({ onDayExpanded })
    const toggle = screen.getByRole('button', { expanded: true })
    await user.click(toggle)
    await user.click(toggle)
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
