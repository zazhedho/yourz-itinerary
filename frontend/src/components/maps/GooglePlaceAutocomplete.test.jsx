import { act, fireEvent, render, screen, within } from '@testing-library/react'
import { useState } from 'react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import GooglePlaceAutocomplete from './GooglePlaceAutocomplete'

vi.mock('../../i18n/useT', () => ({ useT: () => ({ t: (key) => key }) }))

const fetchAutocompleteSuggestions = vi.fn()

const ControlledAutocomplete = ({ onPlaceSelect = () => {} }) => {
  const [value, setValue] = useState('')

  return (
    <GooglePlaceAutocomplete
      isLoaded
      name="location_name"
      value={value}
      onChange={(event) => setValue(event.target.value)}
      onPlaceSelect={onPlaceSelect}
    />
  )
}

describe('GooglePlaceAutocomplete', () => {
  beforeEach(() => {
    vi.useFakeTimers()
    fetchAutocompleteSuggestions.mockResolvedValue({ suggestions: [] })
    window.google = {
      maps: {
        importLibrary: vi.fn().mockResolvedValue({
          AutocompleteSessionToken: vi.fn(),
          AutocompleteSuggestion: { fetchAutocompleteSuggestions },
        }),
      },
    }
  })

  afterEach(() => {
    vi.useRealTimers()
    delete window.google
    vi.clearAllMocks()
  })

  it('does not open suggestions for an existing prefilled location', async () => {
    render(
      <GooglePlaceAutocomplete
        isLoaded
        name="location_name"
        value="Monas, Jakarta Pusat"
        onChange={() => {}}
        onPlaceSelect={() => {}}
      />,
    )

    await act(async () => {
      await vi.runAllTimersAsync()
    })

    expect(fetchAutocompleteSuggestions).not.toHaveBeenCalled()
  })

  it.each(['click', 'Enter'])('selects a native list suggestion via %s', async (method) => {
    const place = { displayName: 'Monas', fetchFields: vi.fn().mockResolvedValue(undefined) }
    const onPlaceSelect = vi.fn()
    fetchAutocompleteSuggestions.mockResolvedValue({
      suggestions: [{ placePrediction: { text: 'Monas', placeId: 'monas', toPlace: () => place } }],
    })
    render(<ControlledAutocomplete onPlaceSelect={onPlaceSelect} />)
    await act(async () => { await vi.runAllTimersAsync() })
    const input = screen.getByRole('textbox')
    fireEvent.change(input, { target: { value: 'Mon' } })
    await act(async () => { await vi.advanceTimersByTimeAsync(250) })
    const option = within(screen.getByRole('list')).getByRole('button', { name: 'Monas' })

    if (method === 'click') fireEvent.click(option)
    else fireEvent.keyDown(input, { key: 'Enter' })
    await act(async () => { await Promise.resolve() })

    expect(onPlaceSelect).toHaveBeenCalledWith(place)
    expect(screen.queryByRole('list')).not.toBeInTheDocument()
  })

  it('searches only after the user types', async () => {
    render(<ControlledAutocomplete />)

    await act(async () => {
      await vi.runAllTimersAsync()
    })
    fireEvent.change(screen.getByRole('textbox'), { target: { value: 'Monas' } })
    await act(async () => {
      await vi.advanceTimersByTimeAsync(300)
    })

    expect(fetchAutocompleteSuggestions).toHaveBeenCalled()
  })
})
