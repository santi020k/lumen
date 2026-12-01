import { describe, expect, test } from 'vitest'

import { createThemeBuilderTokens, normalizeThemeBuilderHue } from './theme-builder.js'

describe('theme builder typography and elevation', () => {
  test('exports selected typography and flat shadows together', () => {
    const { tokens } = createThemeBuilderTokens({ fontFamily: 'serif', elevation: 'flat' })
    expect(tokens['ui-font']).toBe('ui-serif, Georgia, serif')
    expect(tokens['ui-shadow-sm']).toBe('none')
    expect(tokens['ui-shadow-md']).toBe('none')
    expect(tokens['ui-shadow-lg']).toBe('none')
  })
  test('ignores unrecognized font input and preserves preset defaults', () => {
    const baseline = createThemeBuilderTokens().tokens
    expect(createThemeBuilderTokens({ fontFamily: 'url(https://example.com)', elevation: 'unknown' }).tokens).toEqual(baseline)
    expect(createThemeBuilderTokens({ fontFamily: 'toString' }).tokens).toEqual(baseline)
  })
  test('falls back cleanly for null and blank numeric appearance inputs', () => {
    expect(normalizeThemeBuilderHue(null, 221)).toBe(221)
    expect(normalizeThemeBuilderHue('   ', 221)).toBe(221)
    expect(createThemeBuilderTokens({ accentHue: null, hue: 260 }).accentHue).toBe(50)
    expect(createThemeBuilderTokens({ radiusScale: '   ' }).tokens['ui-radius']).toBe('0.625rem')
  })
})
