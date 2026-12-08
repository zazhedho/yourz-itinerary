import { render } from '@testing-library/react'
import { expect, it } from 'vitest'
import AuthJourney from './AuthJourney'

it('is decorative and hidden from assistive tech', () => {
  const { container } = render(<AuthJourney />)
  expect(container.querySelector('svg')).toHaveAttribute('aria-hidden', 'true')
})
