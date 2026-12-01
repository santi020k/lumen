import { readFile } from 'node:fs/promises'

import { describe, expect, test as it } from 'vitest'

import { createLumenAstroRenderId } from './internal/render-id.js'

const read = (path: string): Promise<string> => readFile(new URL(path, import.meta.url), 'utf8')

describe('createLumenAstroRenderId', () => {
  it('counts per render and per prefix, so every render of a page gets the same ids', () => {
    const first = new Request('https://example.com/')
    const second = new Request('https://example.com/')

    expect(createLumenAstroRenderId(first, 'ui-hero')).toBe('ui-hero-1')
    expect(createLumenAstroRenderId(first, 'ui-hero')).toBe('ui-hero-2')
    expect(createLumenAstroRenderId(first, 'ui-site-header')).toBe('ui-site-header-1')
    expect(createLumenAstroRenderId(second, 'ui-hero')).toBe('ui-hero-1')
    expect(createLumenAstroRenderId(second, 'ui-hero')).toBe('ui-hero-2')
  })

  it.each(['Hero', 'SiteHeader'])('%s derives its fallback id from the render instead of a random UUID', async name => {
    const source = await read(`./components/${name}.astro`)

    expect(source).not.toContain('randomUUID')
    expect(source).toContain('createLumenAstroRenderId(Astro.request,')
  })
})
