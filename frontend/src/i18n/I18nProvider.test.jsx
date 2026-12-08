import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, expect, it, vi } from 'vitest'
import { I18nProvider } from './I18nProvider'
import { useT } from './useT'

const Consumer = () => {
  const { language, setLanguage, t } = useT()
  return <><span>{t('trips')}</span><button onClick={() => setLanguage(language === 'en' ? 'id' : 'en')}>switch</button></>
}

afterEach(() => { vi.unstubAllGlobals() })

it('chooses browser language and persists a change with document language', async () => {
  const storage = new Map()
  vi.stubGlobal('localStorage', { getItem: (key) => storage.get(key), setItem: (key, value) => storage.set(key, value) })
  vi.stubGlobal('navigator', { language: 'id-ID' })
  render(<I18nProvider><Consumer /></I18nProvider>)
  expect(screen.getByText('Perjalanan')).toBeInTheDocument()
  await userEvent.click(screen.getByRole('button', { name: 'switch' }))
  expect(screen.getByText('Trips')).toBeInTheDocument()
  expect(window.localStorage.getItem('language')).toBe('en')
  expect(document.documentElement.lang).toBe('en')
})
