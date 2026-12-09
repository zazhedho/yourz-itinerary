import { afterEach, describe, expect, it } from 'vitest'
import { getRuntimeConfigValue } from '../utils/runtimeConfig'

describe('Unsplash runtime key', () => {
  afterEach(() => { delete window.ENV_CONFIG })

  it('is read from the runtime env-config.js', () => {
    window.ENV_CONFIG = { UNSPLASH_ACCESS_KEY: ' runtime-key ' }
    expect(getRuntimeConfigValue('UNSPLASH_ACCESS_KEY', 'VITE_UNSPLASH_ACCESS_KEY')).toBe('runtime-key')
  })
})
