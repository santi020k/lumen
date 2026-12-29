import { expect, test } from 'vitest'

import {
  composite,
  contrastRatio,
  gradientStops,
  mixColors,
  parseColor,
  type Rgba,
  relativeLuminance,
  worstContrast
} from './button-mixer-contrast'

const black: Rgba = { r: 0, g: 0, b: 0, a: 1 }
const white: Rgba = { r: 255, g: 255, b: 255, a: 1 }
const red: Rgba = { r: 255, g: 0, b: 0, a: 1 }
const green: Rgba = { r: 0, g: 255, b: 0, a: 1 }

test('parses computed color syntaxes', () => {
  expect(parseColor('rgb(255, 0, 0)')).toEqual(red)
  expect(parseColor('rgba(0, 0, 0, 0.5)')).toEqual({ r: 0, g: 0, b: 0, a: 0.5 })
  expect(parseColor('rgb(0 255 0 / 50%)')).toEqual({ ...green, a: 0.5 })
  expect(parseColor('color(srgb 1 0 0)')).toEqual(red)
  expect(parseColor('color(srgb 1 1 1 / 0.25)')).toEqual({ ...white, a: 0.25 })
  expect(parseColor('#fff')).toEqual(white)
  expect(parseColor('#ff000080')).toEqual({ ...red, a: 128 / 255 })
  expect(parseColor('transparent')).toEqual({ r: 0, g: 0, b: 0, a: 0 })
  expect(parseColor('oklab(0.5 0 0)')).toBeNull()
  expect(parseColor('rgb(nope)')).toBeNull()
})

test('computes WCAG luminance and contrast', () => {
  expect(relativeLuminance(white)).toBeCloseTo(1, 10)
  expect(relativeLuminance(black)).toBe(0)
  expect(contrastRatio(black, white)).toBeCloseTo(21, 10)
  expect(contrastRatio(white, black)).toBeCloseTo(21, 10)
  expect(contrastRatio(white, { r: 118, g: 118, b: 118, a: 1 })).toBeCloseTo(4.54, 2)
})

test('composites and mixes with premultiplied alpha', () => {
  expect(composite({ ...black, a: 0.5 }, white)).toEqual({ r: 127.5, g: 127.5, b: 127.5, a: 1 })
  expect(mixColors(red, { r: 0, g: 0, b: 0, a: 0 }, 0.5)).toEqual({ ...red, a: 0.5 })
})

test('finds a lower contrast inside a gradient than at either end', () => {
  const ends = Math.min(contrastRatio(black, red), contrastRatio(black, green))
  const mid = mixColors(red, green, 0.5)
  expect(relativeLuminance(mid)).toBeLessThan(relativeLuminance(red))
  const worst = worstContrast(black, [red, green], white)
  expect(worst).toBeLessThan(ends)
  expect(worst).toBeLessThan(contrastRatio(black, mid))
})

test('uses the base for solids and composites translucent text', () => {
  expect(worstContrast(white, [], black)).toBeCloseTo(21, 10)
  expect(worstContrast({ ...white, a: 0 }, [], black)).toBe(1)
})

test('extracts gradient stops in a linear scan', () => {
  expect(gradientStops('linear-gradient(135deg, rgb(1, 2, 3) 0%, color(srgb 1 0 0 / 0.5) 100%)')).toEqual([
    'rgb(1, 2, 3)',
    'color(srgb 1 0 0 / 0.5)'
  ])
  expect(gradientStops('linear-gradient(in oklab 90deg, #fff, transparent)')).toEqual(['#fff', 'transparent'])
  expect(gradientStops('url("a.png")')).toEqual([])
  const long = `linear-gradient(${'('.repeat(50_000)}`
  expect(gradientStops(long)).toEqual([])
})
