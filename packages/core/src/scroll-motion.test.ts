import { describe, expect, test } from 'vitest'

import {
  lumenParallaxDefaultFrom,
  lumenParallaxDefaultTo,
  lumenParallaxStyleProperties,
  normalizeLumenParallaxOffset,
  normalizeLumenParallaxZoom,
  normalizeLumenViewProgressRange,
  resolveLumenParallax
} from './scroll-motion.js'

describe('resolveLumenParallax', () => {
  test('uses symmetric defaults and no zoom', () => {
    expect(resolveLumenParallax()).toEqual({ from: lumenParallaxDefaultFrom, to: lumenParallaxDefaultTo, zoom: 1 })
  })

  test('accepts numbers and numeric attribute strings', () => {
    expect(resolveLumenParallax({ from: '-3', to: 3, zoom: '1.08' })).toEqual({ from: -3, to: 3, zoom: 1.08 })
    expect(resolveLumenParallax({ from: 0, to: -20 })).toEqual({ from: 0, to: -20, zoom: 1 })
  })

  test('clamps offsets to half a child height and zoom to 1–1.5', () => {
    expect(resolveLumenParallax({ from: -400, to: 400, zoom: 9 })).toEqual({ from: -50, to: 50, zoom: 1.5 })
    expect(normalizeLumenParallaxZoom(0.2)).toBe(1)
  })

  test.each([undefined, null, '', '  ', 'abc', Number.NaN, Number.POSITIVE_INFINITY, {}, '12px'])(
    'falls back for unusable input %s', value => {
      expect(normalizeLumenParallaxOffset(value, 4)).toBe(4)
      expect(normalizeLumenParallaxZoom(value)).toBe(1)
    }
  )

  test('rounds to two decimals so every adapter writes the same inline style', () => {
    expect(resolveLumenParallax({ from: -3.14159, zoom: 1.123456 })).toEqual({ from: -3.14, to: 6, zoom: 1.12 })
  })

  test('treats adversarial-length numeric strings that overflow to Infinity as unusable', () => {
    expect(normalizeLumenParallaxOffset('9'.repeat(50_000), 0)).toBe(0)
    expect(normalizeLumenParallaxOffset(`-${'9'.repeat(50_000)}`, 0)).toBe(0)
    expect(normalizeLumenParallaxZoom('9'.repeat(50_000))).toBe(1)
  })
})

test('lumenParallaxStyleProperties writes percentage offsets and a plain number zoom', () => {
  expect(lumenParallaxStyleProperties({ from: -3, to: 4, zoom: 1.08 })).toEqual({
    '--ui-parallax-from': '-3%',
    '--ui-parallax-to': '4%',
    '--ui-parallax-zoom': '1.08'
  })
})

test('lumenParallaxStyleProperties omits zoom at 1 so resting children keep scale none', () => {
  expect(lumenParallaxStyleProperties({ from: 0, to: -20, zoom: 1 })).toEqual({
    '--ui-parallax-from': '0%',
    '--ui-parallax-to': '-20%'
  })
})

describe('normalizeLumenViewProgressRange', () => {
  test.each(['cover', 'contain', 'entry', 'exit'] as const)('keeps %s', range => {
    expect(normalizeLumenViewProgressRange(range)).toBe(range)
  })

  test.each([undefined, null, '', 'COVER', 'entry-crossing', 3])('falls back to cover for %s', value => {
    expect(normalizeLumenViewProgressRange(value)).toBe('cover')
  })
})
