import { describe, expect, test as it } from 'vitest'

import {
  type LumenErrorStateAnnouncement,
  type LumenMetricTone,
  resolveLumenBannerColors,
  resolveLumenBannerTone,
  resolveLumenErrorStateLiveRegion,
  resolveLumenListRowBackground,
  resolveLumenMetricColor,
  resolveLumenMetricSurface,
  resolveLumenSectionTitleStyle,
  resolveLumenStatusBarIconName
} from './structured-recipes.js'
import { createLumenTheme, lumenDarkTheme, lumenLightTheme } from './theme.js'
import { paperTheme } from './themes/paper.js'
import { signalTheme } from './themes/signal.js'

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

describe('list row fills', () => {
  const { colors } = lumenLightTheme

  it('keeps resting rows transparent and fills selected rows with brand-soft, even while pressed', () => {
    expect(resolveLumenListRowBackground(colors, { active: false, selected: false })).toBe('transparent')
    expect(resolveLumenListRowBackground(colors, { active: false, selected: true })).toBe(colors.brandSoft)
    expect(resolveLumenListRowBackground(colors, { active: true, selected: true })).toBe(colors.brandSoft)
  })

  it('fills pressed and hovered rows with surface-muted, like web list options and the other adapters', () => {
    expect(resolveLumenListRowBackground(colors, { active: true, selected: false })).toBe(colors.surfaceMuted)
    expect(resolveLumenListRowBackground(lumenDarkTheme.colors, { active: true, selected: false })).toBe(
      lumenDarkTheme.colors.surfaceMuted
    )
  })
})

describe('section title typography', () => {
  it('uses an 18pt bold title with -0.01em tracking in the theme family by default', () => {
    const bundled = createLumenTheme('light', { fonts: 'bundled' })

    expect(resolveLumenSectionTitleStyle(bundled, 'ios')).toEqual({
      color: bundled.colors.ink,
      fontFamily: 'Inter',
      fontSize: 18,
      fontWeight: String(bundled.fontWeights.bold),
      letterSpacing: -0.18,
      lineHeight: 22.5
    })
  })

  it("follows Paper's serif headings on every platform", () => {
    const paper = createLumenTheme('light', { definition: paperTheme })

    expect(resolveLumenSectionTitleStyle(paper, 'ios').fontFamily).toBe('Georgia')
    expect(resolveLumenSectionTitleStyle(paper, 'android').fontFamily).toBe('serif')
    expect(resolveLumenSectionTitleStyle(paper, 'web').fontFamily).toBe('serif')
  })

  it("applies a theme's heading weight, tracking and family", () => {
    const signal = createLumenTheme('light', { definition: signalTheme, fonts: 'bundled' })
    const style = resolveLumenSectionTitleStyle(signal, 'ios')

    expect(style.fontWeight).toBe('800')
    expect(style.letterSpacing).toBeCloseTo(-0.035 * 18)
    expect(style.fontFamily).toBe('Bricolage Grotesque')
  })
})
