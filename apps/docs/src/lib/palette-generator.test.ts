import { lumenPaletteStarters } from '@santi020k/lumen-core'
import { describe, expect, test as it } from 'vitest'

import { buildPaletteOutputs, isNativeTarget, isPaletteStyle, paletteStyles, starterHex } from './palette-generator'

describe('palette generator page model', () => {
  it('builds CSS, a theme pack and native source from starter seeds', () => {
    const result = buildPaletteOutputs({
      name: 'brand',
      seeds: lumenPaletteStarters.kinjar.seeds,
      nativeTarget: 'compose'
    })

    if (!result.ok) throw new Error(result.message)

    expect(result.css).toContain('[data-lumen-palette="brand"] {')
    expect(JSON.parse(result.pack)).toMatchObject({ schemaVersion: 1, name: 'brand' })
    expect(result.native).toContain('object AppLumenThemes')
    expect(result.findings).toBe(0)
  })

  it.each(['Brand', '1brand', 'brand"]', ''])('reports an invalid palette name %j on the name field', name => {
    expect(buildPaletteOutputs({ name, seeds: { brand: '#0f766e' }, nativeTarget: 'swiftui' })).toMatchObject({
      ok: false,
      field: 'name'
    })
  })

  it('reports invalid seeds without throwing', () => {
    const result = buildPaletteOutputs({ name: 'brand', seeds: { brand: 'teal' }, nativeTarget: 'swiftui' })

    expect(result).toMatchObject({ ok: false, field: 'seeds' })

    if (result.ok) throw new Error('Invalid seeds must return a field error.')

    expect(result.message).toMatch(/brand seed/u)
  })

  it('converts starter channels to color-picker hex values', () => {
    expect(starterHex('0 0% 100%')).toBe('#ffffff')
    expect(starterHex(lumenPaletteStarters.studio.seeds.brand)).toMatch(/^#[\da-f]{6}$/u)
  })

  it('offers the style presets and native targets', () => {
    expect(paletteStyles).toEqual(['default', 'paper', 'luminous', 'voltage', 'studio', 'signal', 'classic'])
    expect(paletteStyles.every(isPaletteStyle)).toBe(true)
    // Studio returns as a product theme; the color-only Lumen 5 themes stay retired.
    expect(isPaletteStyle('studio')).toBe(true)
    for (const retired of ['field', 'clay', 'kinjar']) expect(isPaletteStyle(retired)).toBe(false)
    expect(['react-native', 'swiftui', 'compose'].every(isNativeTarget)).toBe(true)
    expect(isNativeTarget('flutter')).toBe(false)
  })
})
