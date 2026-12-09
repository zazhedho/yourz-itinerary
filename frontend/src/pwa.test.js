import { existsSync, readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { describe, expect, it } from 'vitest'

const publicFile = (name) => resolve(import.meta.dirname, '..', 'public', name)

describe('PWA manifest', () => {
  it('declares an installable standalone app named Zego with icons that exist', () => {
    const manifest = JSON.parse(readFileSync(publicFile('site.webmanifest'), 'utf8'))
    expect(manifest).toMatchObject({ id: '/', name: 'Zego', short_name: 'Zego', start_url: '/trips', scope: '/', display: 'standalone', lang: 'id-ID' })
    expect(manifest.icons.map((icon) => icon.purpose)).toEqual(['any', 'any', 'maskable'])
    for (const icon of manifest.icons) expect(existsSync(publicFile(icon.src.slice(1)))).toBe(true)
  })
})
