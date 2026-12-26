import { lumenPaletteStarters } from '@santi020k/lumen-core'
import { describe, expect, test as it } from 'vitest'

import {
  buildPaletteOutputs,
  gradientDefaults,
  isNativeTarget,
  isPaletteStyle,
  paletteStyles,
  starterHex,
  statusMessage
} from './palette-generator'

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
    expect(paletteStyles).toEqual([
      'default',
      'paper',
      'luminous',
      'voltage',
      'studio',
      'mono',
      'aura',
      'dots',
      'signal',
      'classic'
    ])
    expect(paletteStyles.every(isPaletteStyle)).toBe(true)
    // Studio returns as a product theme; the color-only Lumen 5 themes stay retired.
    expect(isPaletteStyle('studio')).toBe(true)
    for (const retired of ['field', 'clay', 'kinjar']) expect(isPaletteStyle(retired)).toBe(false)
    expect(['react-native', 'swiftui', 'compose'].every(isNativeTarget)).toBe(true)
    expect(isNativeTarget('flutter')).toBe(false)
  })

  it('exports the same gradient in the palette CSS, theme pack and native source', () => {
    const result = buildPaletteOutputs({
      name: 'brand',
      seeds: { ...lumenPaletteStarters.clay.seeds, brandGradient: { ...gradientDefaults } },
      nativeTarget: 'swiftui'
    })

    if (!result.ok) throw new Error(result.message)

    expect(result.palette.gradient?.light.stops).toHaveLength(3)
    expect(result.css).toContain('  --_palette-brand-fill: linear-gradient(135deg, hsl(')
    expect(result.css).toContain('  --ui-brand-fill: var(--_palette-brand-fill);')
    expect(JSON.parse(result.pack)).toMatchObject({ brandGradient: result.palette.gradient })
    expect(result.native).toContain('brandGradient: LumenBrandGradient(angle: 135')
    expect(result.findings).toBe(0)
  })

  it('resets the brand fill when the palette has no gradient', () => {
    const result = buildPaletteOutputs({
      name: 'brand',
      seeds: lumenPaletteStarters.clay.seeds,
      nativeTarget: 'swiftui'
    })

    if (!result.ok) throw new Error(result.message)

    expect(result.palette.gradient).toBeUndefined()
    expect(result.css).toContain('  --ui-brand-fill: initial;')
    expect(result.pack).not.toContain('brandGradient')
    expect(result.native).not.toContain('LumenBrandGradient')
  })

  it('reports a gradient on monochrome ink actions as a seed error', () => {
    const result = buildPaletteOutputs({
      name: 'brand',
      seeds: { ...lumenPaletteStarters.studio.seeds, brandGradient: { to: gradientDefaults.to } },
      nativeTarget: 'swiftui'
    })

    expect(result).toMatchObject({ ok: false, field: 'seeds' })

    if (result.ok) throw new Error('Ink actions with a gradient must return a field error.')

    expect(result.message).toMatch(/brandGradient needs actions/u)
  })

  it('reports an out-of-range gradient angle as a seed error', () => {
    expect(
      buildPaletteOutputs({
        name: 'brand',
        seeds: { brand: '#0f766e', brandGradient: { to: gradientDefaults.to, angle: 400 } },
        nativeTarget: 'swiftui'
      })
    ).toMatchObject({ ok: false, field: 'seeds' })
  })

  it('mentions the gradient in the passing status', () => {
    expect(statusMessage(0, true)).toMatch(/gradient/u)
    expect(statusMessage(0, false)).not.toMatch(/gradient/u)
    expect(statusMessage(2, true)).toMatch(/^2 contrast findings/u)
  })
})
