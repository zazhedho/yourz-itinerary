import { render, waitFor } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import { I18nContext } from '../../i18n/context'
import GoogleIdentityButton from './GoogleIdentityButton'

vi.mock('../../utils/runtimeConfig', () => ({ getGoogleClientId: () => 'client' }))

describe('GoogleIdentityButton', () => {
  it('passes the selected language to Google and updates it', async () => {
    const renderButton = vi.fn()
    const initialize = vi.fn()
    window.google = { accounts: { id: { initialize, renderButton } } }
    const t = (key) => key
    const view = (language) => <I18nContext.Provider value={{ language, t }}><GoogleIdentityButton /></I18nContext.Provider>
    const { rerender } = render(view('id'))
    await waitFor(() => expect(renderButton).toHaveBeenLastCalledWith(expect.anything(), expect.objectContaining({ locale: 'id' })))
    rerender(view('en'))
    await waitFor(() => expect(renderButton).toHaveBeenLastCalledWith(expect.anything(), expect.objectContaining({ locale: 'en' })))
    expect(initialize).toHaveBeenCalledTimes(2)
    delete window.google
  })
})
