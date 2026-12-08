import { expect, it } from 'vitest'
import { formatDate, formatDateRange, formatMoney } from './formatters'

it('formats dates and currency for the selected locale', () => {
  expect(formatDate('2026-06-10', 'en-US')).toBe('Jun 10, 2026')
  expect(formatDate('2026-06-10', 'id-ID')).toBe('10 Jun 2026')
  expect(formatMoney(1000, 'USD', 'en-US')).toBe('$1,000')
  expect(formatDateRange('', '', 'en-US')).toBe('Dates not set')
})
