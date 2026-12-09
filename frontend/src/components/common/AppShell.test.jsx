import { render, screen, within } from '@testing-library/react'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { beforeEach, describe, expect, it, vi } from 'vitest'

import { I18nProvider } from '../../i18n/I18nProvider'
import AppShell from './AppShell'

vi.mock('../../hooks/useAuth', () => ({
  useAuth: () => ({ user: { id: 'user-1', name: 'User' } }),
}))

const renderShell = (initialPath) => render(
  <I18nProvider>
    <MemoryRouter initialEntries={[initialPath]}>
      <Routes>
        <Route element={<AppShell />}>
          <Route path="/trips" element={<div>Trips page</div>} />
          <Route path="/trips/new" element={<div>New trip page</div>} />
          <Route path="/account" element={<div>Account page</div>} />
        </Route>
      </Routes>
    </MemoryRouter>
  </I18nProvider>,
)

beforeEach(() => {
  const storage = new Map([['language', 'en']])
  vi.stubGlobal('localStorage', { getItem: (key) => storage.get(key), setItem: (key, value) => storage.set(key, value) })
})

describe('AppShell', () => {
  it.each([
    ['/trips', 'Trips'],
    ['/trips/new', 'New'],
    ['/account', 'Account'],
  ])('shows three navigation targets and marks %s active', (path, active) => {
    renderShell(path)
    const nav = within(screen.getByRole('navigation', { name: 'Primary navigation' }))
    for (const [name, href] of [['Trips', '/trips'], ['New', '/trips/new'], ['Account', '/account']]) {
      const link = nav.getByRole('link', { name })
      expect(link).toHaveAttribute('href', href)
      if (name === active) expect(link).toHaveAttribute('aria-current', 'page')
      else expect(link).not.toHaveAttribute('aria-current')
    }
  })

  it('keeps the language switch out of the primary navigation', () => {
    renderShell('/trips')
    expect(screen.queryByRole('group', { name: 'Language' })).not.toBeInTheDocument()
  })
})

describe('AppShell brand', () => {
  it('links the brand mark and name to the trips page', () => {
    renderShell('/trips')
    const brand = screen.getByRole('link', { name: 'Yourz Itinerary' })
    expect(brand).toHaveAttribute('href', '/trips')
    expect(brand.querySelector('svg[aria-hidden="true"]')).toBeInTheDocument()
  })
})
