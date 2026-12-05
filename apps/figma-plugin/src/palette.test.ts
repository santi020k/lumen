import { lumenPaletteStarters, parseLumenPaletteSeeds } from '@santi020k/lumen-core'
import { expect, test } from 'vitest'

import { isPalette, paletteCss, paletteLabel, paletteName, paletteSeeds, paletteStarters } from './palette.js'

test('offers only the core starters that replace retired color-only themes', () => {
  for (const starter of Object.keys(paletteStarters)) {
    expect(Object.keys(lumenPaletteStarters)).toContain(starter)
  }
  // Studio is a Lumen 6 product theme, so its retired colors are not offered as a starter.
  expect(isPalette('studio')).toBe(false)
})

test('seeds starters from core and custom palettes from the brand color', () => {
  expect(paletteSeeds('clay')).toEqual(lumenPaletteStarters.clay.seeds)
  expect(paletteSeeds('#7c3aed')).toEqual({ brand: '#7c3aed' })
  expect(() => parseLumenPaletteSeeds(paletteSeeds('#7c3aed'))).not.toThrow()
  expect(paletteName('kinjar')).toBe('kinjar')
  expect(paletteName('#7c3aed')).toBe('brand-7c3aed')
  expect(paletteLabel('field')).toBe('Field palette')
  expect(paletteLabel('#7c3aed')).toBe('brand palette (#7c3aed)')
})

test.each(['field', 'clay', 'kinjar', '#000000', '#ffffff', '#7c3aed'] as const)(
  'generates scoped light and dark CSS for %s',
  palette => {
    const css = paletteCss(palette)
    const name = paletteName(palette)
    expect(css).toContain(`[data-lumen-palette="${name}"] {`)
    expect(css).toContain(`@scope ([data-lumen-palette="${name}"])`)
    expect(css).toContain(`--_palette-${name}-brand:`)
    expect(css).toContain('--ui-brand-fill: initial;')
    expect(css).not.toContain('</style')
  }
)

test('rejects values that are not starters or lowercase six-digit colors', () => {
  for (const value of ['#7C3AED', '#7c3', 'rgb(0 0 0)', '7c3aed', 'field ', '__proto__', 'constructor', undefined]) {
    expect(isPalette(value)).toBe(false)
  }
})
