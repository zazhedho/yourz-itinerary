import { render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { beforeEach, describe, expect, it } from 'vitest'

import { I18nProvider } from '../../i18n/I18nProvider'
import AuthHeroHeader from './AuthHeroHeader'

beforeEach(() => {
  window.localStorage.setItem('language', 'en')
})

describe('AuthHeroHeader', () => {
  it('shows the brand badge linking to login with the mark, next to the language switch', () => {
    render(
      <I18nProvider>
        <MemoryRouter>
          <AuthHeroHeader />
        </MemoryRouter>
      </I18nProvider>,
    )
    const brand = screen.getByRole('link', { name: 'Yourz Itinerary' })
    expect(brand).toHaveAttribute('href', '/login')
    expect(brand).toHaveClass('auth-brand-badge')
    expect(brand.querySelector('svg[aria-hidden="true"]')).toBeInTheDocument()
    expect(screen.getByRole('group', { name: /language/i })).toBeInTheDocument()
  })
})
