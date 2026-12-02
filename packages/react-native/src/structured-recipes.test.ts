import { describe, expect, test as it } from 'vitest'

import {
  type LumenErrorStateAnnouncement,
  type LumenMetricTone,
  resolveLumenBannerColors,
  resolveLumenBannerTone,
  resolveLumenErrorStateLiveRegion,
  resolveLumenMetricColor,
  resolveLumenMetricSurface,
  resolveLumenStatusBarIconName
} from './structured-recipes.js'
import { lumenDarkTheme, lumenLightTheme } from './theme.js'

describe('Lumen React Native structured component recipes', () => {
  it('maps metric tones to semantic colors', () => {
    expect(resolveLumenMetricColor(lumenLightTheme.colors, 'accent')).toBe(lumenLightTheme.colors.accent)
    expect(resolveLumenMetricColor(lumenDarkTheme.colors, 'neutral')).toBe(lumenDarkTheme.colors.inkMuted)
  })

  it('uses restrained semantic banner surfaces', () => {
    expect(resolveLumenBannerColors(lumenLightTheme.colors, 'default')).toEqual({
      accentColor: lumenLightTheme.colors.brand,
      backgroundColor: lumenLightTheme.colors.surface,
      borderColor: lumenLightTheme.colors.line
    })
    expect(resolveLumenBannerColors(lumenDarkTheme.colors, 'success')).toEqual({
      accentColor: lumenDarkTheme.colors.success,
      backgroundColor: '#1D2326',
      borderColor: '#4C6661'
    })
    expect(resolveLumenBannerColors(lumenLightTheme.colors, 'destructive')).toEqual({
      accentColor: lumenLightTheme.colors.danger,
      backgroundColor: '#FBF2F2',
      borderColor: '#CAA6AA'
    })
  })

  it('maps banner variants to the tone that picks their leading icon', () => {
    expect(resolveLumenStatusBarIconName(resolveLumenBannerTone('default'))).toBe('info')
    expect(resolveLumenStatusBarIconName(resolveLumenBannerTone('destructive'))).toBe('octagon-x')
    expect(resolveLumenStatusBarIconName(resolveLumenBannerTone('warning'))).toBe('triangle-exclamation-point')
  })

  it('gives metric containers opaque tone surfaces', () => {
    expect(resolveLumenMetricSurface(lumenLightTheme.colors, 'danger')).toEqual({
      backgroundColor: '#FBF2F2',
      borderColor: '#CAA6AA'
    })

    for (const tone of ['accent', 'brand', 'neutral', 'success', 'warning'] as const) {
      const surface = resolveLumenMetricSurface(lumenDarkTheme.colors, tone)

      expect(surface.backgroundColor).toMatch(/^#[\dA-F]{6}$/u)
      expect(surface.borderColor).toMatch(/^#[\dA-F]{6}$/u)
    }
  })

  it.each<[LumenMetricTone, ReturnType<typeof resolveLumenStatusBarIconName>]>([
    ['accent', 'info'],
    ['brand', 'info'],
    ['danger', 'octagon-x'],
    ['neutral', 'circle'],
    ['success', 'circle-check'],
    ['warning', 'triangle-exclamation-point']
  ])('maps the %s tone to a visible semantic icon', (tone, expected) => {
    expect(resolveLumenStatusBarIconName(tone)).toBe(expected)
  })

  it.each<[LumenErrorStateAnnouncement, ReturnType<typeof resolveLumenErrorStateLiveRegion>]>([
    ['assertive', 'assertive'],
    ['off', 'none'],
    ['polite', 'polite']
  ])('maps the %s announcement to a native live region', (value, expected) => {
    expect(resolveLumenErrorStateLiveRegion(value)).toBe(expected)
  })
})
