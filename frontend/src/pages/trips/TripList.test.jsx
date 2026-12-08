import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { I18nContext } from '../../i18n/context'
import en from '../../i18n/en'
import tripService from '../../services/tripService'
import TripList from './TripList'

vi.mock('../../services/tripService', () => ({ default: { getAll: vi.fn() } }))
vi.mock('../../services/unsplashService', () => ({ getDestinationPhoto: vi.fn().mockResolvedValue(null) }))

const date = (offset) => {
  const value = new Date()
  value.setDate(value.getDate() + offset)
  return `${value.getFullYear()}-${String(value.getMonth() + 1).padStart(2, '0')}-${String(value.getDate()).padStart(2, '0')}`
}
const fixtures = [
  { id: 1, title: 'Later', start_date: date(12), end_date: date(14) },
  { id: 2, title: 'Old', start_date: date(-20), end_date: date(-18) },
  { id: 3, title: 'Soon', start_date: date(2), end_date: date(3) },
  { id: 4, title: 'Now', start_date: date(-1), end_date: date(1) },
  { id: 5, title: 'Recent', start_date: date(-5), end_date: date(-4) },
]
const show = () => render(<I18nContext.Provider value={{ language: 'en', locale: 'en-US', t: (key) => en[key] }}><MemoryRouter><TripList /></MemoryRouter></I18nContext.Provider>)
const response = (trtrips) => ({ data: { data: trtrips } })

describe('TripList', () => {
  beforeEach(() => { vi.clearAllMocks() })
  it('filters, counts and sorts trips by schedule', async () => {
    tripService.getAll.mockResolvedValue(response(fixtures))
    const user = userEvent.setup()
    show()
    const filters = await screen.findByRole('group', { name: 'Filter trips' })
    expect(filters.tagName).toBe('FIELDSET')
    expect(within(filters).getByRole('button', { name: /ongoing.*1/i })).toHaveAttribute('aria-pressed', 'true')
    await user.click(screen.getByRole('button', { name: /upcoming.*2/i }))
    expect(screen.getAllByRole('heading', { level: 2 }).map((node) => node.textContent)).toEqual(['Soon', 'Later'])
    await user.click(screen.getByRole('button', { name: /past.*2/i }))
    expect(screen.getAllByRole('heading', { level: 2 }).map((node) => node.textContent)).toEqual(['Recent', 'Old'])
    await user.click(screen.getByRole('button', { name: /ongoing.*1/i }))
    expect(screen.getByRole('heading', { name: 'Now' })).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: /all.*5/i }))
    expect(screen.getAllByRole('heading', { level: 2 })).toHaveLength(5)
  })
  it('offers creation for an empty list', async () => {
    tripService.getAll.mockResolvedValue(response([]))
    show()
    expect(await screen.findByRole('link', { name: 'Create your first trip' })).toHaveAttribute('href', '/trips/new')
  })
  it('shows loading, an error, and retries', async () => {
    let reject
    tripService.getAll.mockReturnValueOnce(new Promise((_, fail) => { reject = fail })).mockResolvedValueOnce(response(fixtures))
    const user = userEvent.setup()
    show()
    expect(screen.getByRole('status')).toHaveAccessibleName('Loading trips')
    reject(new Error('offline'))
    const alert = await screen.findByRole('alert')
    expect(within(alert).getByText('Could not load trips')).toBeInTheDocument()
    await user.click(within(alert).getByRole('button', { name: 'Try again' }))
    expect(await screen.findByRole('heading', { name: 'Now' })).toBeInTheDocument()
  })
  it('offers creation when a selected filter has no trips', async () => {
    tripService.getAll.mockResolvedValue(response([fixtures[0]]))
    const user = userEvent.setup()
    show()
    await user.click(await screen.findByRole('button', { name: /past.*0/i }))
    expect(screen.getByRole('link', { name: 'Create your first trip' })).toBeInTheDocument()
  })
})

it.each([[fixtures.slice(0, 1), 'upcoming'], [[fixtures[1]], 'all']])('chooses the available default filter', async (trips, filter) => {
  tripService.getAll.mockResolvedValue(response(trips))
  show()
  expect(await screen.findByRole('button', { name: new RegExp(filter, 'i') })).toHaveAttribute('aria-pressed', 'true')
})
