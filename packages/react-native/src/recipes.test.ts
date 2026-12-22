import { describe, expect, test as it } from 'vitest'

import {
  mixLumenColors,
  resolveLumenActionAppearance,
  resolveLumenActionBrandGradient,
  resolveLumenBadgeBrandGradient,
  resolveLumenBadgeColors,
  resolveLumenButtonColors,
  resolveLumenButtonOpacity,
  resolveLumenButtonSize,
  resolveLumenCardBorderColor,
  resolveLumenControlMinHeight,
  resolveLumenDisabledButtonColors,
  resolveLumenFieldChrome,
  resolveLumenFontFamilyStyle,
  resolveLumenGradientImage,
  resolveLumenHeadingFontFamilyStyle,
  resolveLumenIconButtonSize,
  resolveLumenIconSize,
  resolveLumenOverlayShadowStyle,
  resolveLumenShadowStyle,
  resolveLumenSurfaceColor,
  resolveLumenTextColor,
  resolveLumenToneSurface,
  withLumenAlpha
} from './recipes.js'
import { createLumenTheme, lumenDarkTheme, lumenLightTheme } from './theme.js'
import { auraTheme } from './themes/aura.js'
import { luminousTheme } from './themes/luminous.js'
import { paperTheme } from './themes/paper.js'
import { signalTheme } from './themes/signal.js'
import { studioTheme } from './themes/studio.js'
import { voltageTheme } from './themes/voltage.js'
import { lumenColorMix, lumenControlMetrics, lumenShadows } from './tokens.generated.js'

const tokenShadow = (scheme: 'dark' | 'light', level: 'lg' | 'md' | 'sm', color: string) => {
  const token = lumenShadows[scheme][level]

  return {
    blurRadius: token.blur,
    color,
    offsetX: token.offsetX,
    offsetY: token.offsetY,
    spreadDistance: token.spread
  }
}

describe('Lumen React Native color mixing', () => {
  it('matches CSS color-mix in sRGB with rounded gamma-encoded channels', () => {
    expect(mixLumenColors('#FF0000', '#FFFFFF', 0.06)).toBe('#FFF0F0')
    expect(mixLumenColors('#000000', '#ffffff', 0.5)).toBe('#808080')
    expect(mixLumenColors('#CDCDD5', '#FFFFFF', 0.55)).toBe('#E4E4E8')
    expect(mixLumenColors('#bf2a22', '#cdcdd5', 0.7)).toBe('#C35B58')
  })

  it('returns the full first or second color at the weight bounds and clamps out-of-range weights', () => {
    expect(mixLumenColors('#123456', '#ABCDEF', 1)).toBe('#123456')
    expect(mixLumenColors('#123456', '#ABCDEF', 0)).toBe('#ABCDEF')
    expect(mixLumenColors('#123456', '#ABCDEF', 4)).toBe('#123456')
    expect(mixLumenColors('#123456', '#ABCDEF', -1)).toBe('#ABCDEF')
  })

  it.each([
    ['rgb(255, 0, 0)', '#FFFFFF', 0.5],
    ['#F00', '#FFFFFF', 0.5],
    ['#FF000080', '#FFFFFF', 0.5],
    ['#FF0000', 'white', 0.5],
    ['#FF0000', '#FFFFFF', Number.NaN],
    ['#FF0000', '#FFFFFF', Number.POSITIVE_INFINITY]
  ])('returns %s unchanged when an input is not mixable', (first, second, weight) => {
    expect(mixLumenColors(first, second, weight)).toBe(first)
  })

  it('mixes opaque tone surfaces into the surface and line, keeping them when a color is not hex', () => {
    expect(resolveLumenToneSurface(lumenLightTheme.colors, lumenLightTheme.colors.danger, 'danger')).toEqual({
      backgroundColor: '#FBF2F2',
      borderColor: '#CAA6AA'
    })
    expect(resolveLumenToneSurface(lumenLightTheme.colors, lumenLightTheme.colors.warning, 'warning')).toEqual({
      backgroundColor: '#F8F3EB',
      borderColor: '#C3AE98'
    })
    expect(resolveLumenToneSurface(lumenDarkTheme.colors, lumenDarkTheme.colors.success, 'success')).toEqual({
      backgroundColor: '#1D2326',
      borderColor: '#4C6661'
    })
    expect(resolveLumenToneSurface(lumenLightTheme.colors, 'rgb(1, 2, 3)', 'danger')).toEqual({
      backgroundColor: lumenLightTheme.colors.surface,
      borderColor: lumenLightTheme.colors.line
    })
  })

  it('lightens default card edges toward the surface and keeps the line for named depth', () => {
    expect(resolveLumenCardBorderColor(lumenLightTheme)).toBe(
      mixLumenColors(lumenLightTheme.colors.line, lumenLightTheme.colors.surface, lumenColorMix.cardBorder)
    )
    expect(resolveLumenCardBorderColor(lumenLightTheme)).toBe('#E4E4E8')
    expect(resolveLumenCardBorderColor(lumenDarkTheme)).toBe('#33333B')

    const luminous = createLumenTheme('light', { definition: luminousTheme })
    const studio = createLumenTheme('dark', { definition: studioTheme })

    expect(resolveLumenCardBorderColor(luminous)).toBe(luminous.colors.line)
    expect(resolveLumenCardBorderColor(studio)).toBe(studioTheme.dark.line)
  })
})

describe('Lumen React Native depth', () => {
  it('uses the token shadow scale for each scheme when a theme has no named treatment', () => {
    expect(resolveLumenShadowStyle(lumenLightTheme, 'sm')).toEqual({
      boxShadow: [tokenShadow('light', 'sm', 'rgba(26, 26, 35, 0.05)')]
    })
    expect(resolveLumenShadowStyle(lumenLightTheme, 'lg')).toEqual({
      boxShadow: [tokenShadow('light', 'lg', 'rgba(26, 26, 35, 0.2)')]
    })
    expect(resolveLumenShadowStyle(lumenDarkTheme, 'md')).toEqual({
      boxShadow: [tokenShadow('dark', 'md', 'rgba(0, 0, 0, 0.36)')]
    })
  })

  it('keeps zero-elevation presets flat', () => {
    const flat = createLumenTheme('light', { elevation: { resting: 0, raised: 0, overlay: 0 } })

    expect(resolveLumenShadowStyle(flat, 'sm')).toEqual({})
    expect(resolveLumenOverlayShadowStyle(flat)).toEqual({})
  })

  it('replaces the brand-tinted soft glow with the dark token scale', () => {
    const dark = createLumenTheme('dark', { definition: luminousTheme })

    expect(resolveLumenShadowStyle(dark, 'lg')).toEqual({
      boxShadow: [tokenShadow('dark', 'lg', 'rgba(0, 0, 0, 0.48)')]
    })
    expect(resolveLumenShadowStyle(dark, 'md')).toEqual({
      boxShadow: [tokenShadow('dark', 'md', 'rgba(0, 0, 0, 0.36)')]
    })
  })

  it('layers small and large depth for overlays, and only the large level for edged treatments', () => {
    expect(resolveLumenOverlayShadowStyle(lumenLightTheme)).toEqual({
      boxShadow: [
        tokenShadow('light', 'sm', 'rgba(26, 26, 35, 0.05)'),
        tokenShadow('light', 'lg', 'rgba(26, 26, 35, 0.2)')
      ]
    })

    const signal = createLumenTheme('light', { definition: signalTheme })
    const voltage = createLumenTheme('dark', { definition: voltageTheme })

    expect(resolveLumenOverlayShadowStyle(signal)).toEqual(resolveLumenShadowStyle(signal, 'lg'))
    expect(resolveLumenOverlayShadowStyle(voltage)).toEqual(resolveLumenShadowStyle(voltage, 'lg'))
  })

  it('keeps Studio overlays ringed and shadowed while its cards stay flat', () => {
    const studio = createLumenTheme('light', { definition: studioTheme })
    const overlay = resolveLumenOverlayShadowStyle(studio)

    expect(studio.appearance?.flatCards).toBe(true)
    expect(overlay).toEqual(resolveLumenShadowStyle(studio, 'lg'))
    expect(overlay.boxShadow).toEqual([
      { offsetX: 0, offsetY: 0, blurRadius: 0, spreadDistance: 1, color: 'rgba(23, 23, 23, 0.08)' },
      { offsetX: 0, offsetY: 20, blurRadius: 48, spreadDistance: -16, color: 'rgba(0, 0, 0, 0.36)' }
    ])
  })
})

describe('Lumen React Native field states', () => {
  const restingShadow = [tokenShadow('light', 'sm', 'rgba(26, 26, 35, 0.05)')]
  const state = { disabled: false, focused: false, invalid: false, readOnly: false }
  const { colors } = lumenLightTheme

  it('rests on the surface with a line edge and the small shadow', () => {
    expect(resolveLumenFieldChrome(lumenLightTheme, state)).toEqual({
      backgroundColor: colors.surface,
      borderColor: colors.line,
      boxShadow: restingShadow,
      color: colors.ink
    })
  })

  it('draws a brand edge and halo on focus', () => {
    expect(resolveLumenFieldChrome(lumenLightTheme, { ...state, focused: true })).toEqual({
      backgroundColor: colors.surface,
      borderColor: colors.brand,
      boxShadow: [
        { blurRadius: 0, color: colors.brand, offsetX: 0, offsetY: 0, spreadDistance: 1 },
        {
          blurRadius: 0,
          color: `rgba(74, 44, 221, ${lumenControlMetrics.focusHaloOpacity})`,
          offsetX: 0,
          offsetY: 0,
          spreadDistance: 4
        }
      ],
      color: colors.ink
    })
  })

  it('mixes danger into the edge at rest and switches the focus ring to danger', () => {
    expect(resolveLumenFieldChrome(lumenLightTheme, { ...state, invalid: true })).toMatchObject({
      borderColor: mixLumenColors(colors.danger, colors.line, lumenColorMix.invalidBorder),
      boxShadow: restingShadow
    })

    const focused = resolveLumenFieldChrome(lumenLightTheme, { ...state, focused: true, invalid: true })

    expect(focused.borderColor).toBe(colors.danger)
    expect(focused.boxShadow.map(layer => layer.color)).toEqual([colors.danger, 'rgba(191, 42, 34, 0.18)'])
  })

  it('fills read-only and disabled fields with the muted surface at full opacity', () => {
    expect(resolveLumenFieldChrome(lumenLightTheme, { ...state, readOnly: true })).toEqual({
      backgroundColor: colors.surfaceMuted,
      borderColor: colors.line,
      boxShadow: [],
      color: colors.ink
    })
    expect(resolveLumenFieldChrome(lumenLightTheme, { ...state, disabled: true, focused: true })).toEqual({
      backgroundColor: colors.surfaceMuted,
      borderColor: colors.line,
      boxShadow: [],
      color: colors.inkMuted
    })
  })

  it('keeps the fixed field shadow under named treatments and drops it for flat presets', () => {
    const signal = createLumenTheme('light', { definition: signalTheme })

    expect(resolveLumenFieldChrome(signal, state).boxShadow).toEqual([
      tokenShadow('light', 'sm', 'rgba(26, 26, 35, 0.05)')
    ])
    expect(
      resolveLumenFieldChrome(createLumenTheme('light', { elevation: { resting: 0, raised: 0, overlay: 0 } }), state)
        .boxShadow
    ).toEqual([])
  })
})

describe('Lumen React Native primitive recipes', () => {
  it('maps shared button intents to semantic theme roles', () => {
    expect(resolveLumenButtonColors(lumenLightTheme.colors, 'primary')).toEqual({
      backgroundColor: lumenLightTheme.colors.brandSolid,
      borderColor: lumenLightTheme.colors.brandSolid,
      color: lumenLightTheme.colors.onBrand
    })
    expect(resolveLumenButtonColors(lumenDarkTheme.colors, 'danger').color).toBe(lumenDarkTheme.colors.onDanger)
  })

  it('keeps the tinted muted secondary fill without a line border', () => {
    for (const theme of [lumenLightTheme, lumenDarkTheme]) {
      expect(resolveLumenButtonColors(theme.colors, 'secondary')).toEqual({
        backgroundColor: theme.colors.surfaceMuted,
        borderColor: 'transparent',
        color: theme.colors.ink
      })
    }
  })

  it('keeps semantic tone independent of action hierarchy in both color schemes', () => {
    for (const theme of [lumenLightTheme, lumenDarkTheme]) {
      for (const tone of ['danger', 'success'] as const) {
        const accent = theme.colors[tone]
        const label = mixLumenColors(accent, theme.colors.ink, 0.55)
        expect(resolveLumenButtonColors(theme.colors, 'quiet', undefined, tone)).toEqual({
          backgroundColor: 'transparent',
          borderColor: 'transparent',
          color: label
        })
        expect(resolveLumenButtonColors(theme.colors, 'secondary', undefined, tone)).toEqual({
          backgroundColor: mixLumenColors(accent, theme.colors.surface, 0.08),
          borderColor: 'transparent',
          color: label
        })
        const primary = resolveLumenButtonColors(theme.colors, 'primary', undefined, tone)
        expect(primary.backgroundColor).toBe(accent)
        // Solid success tone uses the same readable ink as the success intent in every scheme.
        const successInk = resolveLumenButtonColors(theme.colors, 'success').color
        expect(primary.color).toBe(tone === 'danger' ? theme.colors.onDanger : successInk)
        expect(resolveLumenButtonColors(theme.colors, 'danger', undefined, tone)).toEqual(primary)
      }
      const appearance = { borderWidth: 1, material: 'solid' } as const
      expect(
        resolveLumenButtonColors(theme.colors, 'quiet', { ...appearance, statusText: theme.colors.ink }, 'success')
          .color
      ).toBe(theme.colors.ink)
      expect(
        resolveLumenButtonColors(theme.colors, 'primary', { ...appearance, onSuccess: theme.colors.ink }, 'success')
          .color
      ).toBe(theme.colors.ink)
    }
    expect(resolveLumenButtonColors(lumenLightTheme.colors, 'secondary', undefined, 'danger')).toEqual({
      backgroundColor: '#FAEEED',
      borderColor: 'transparent',
      color: '#752322'
    })
  })

  it.each([
    ['#FFFFFF', '#FFFFFF', '#000000'],
    ['#000000', '#000000', '#FFFFFF'],
    ['#004400', '#FFFFFF', '#FFFFFF'],
    ['#ffffff', '#182325', '#182325']
  ])('resolves solid success ink for %s without changing its fill', (success, onBrand, expected) => {
    const colors = { ...lumenLightTheme.colors, success, onBrand }
    for (const intent of ['primary', 'success'] as const) {
      expect(resolveLumenButtonColors(colors, intent, undefined, 'success')).toEqual({
        backgroundColor: success,
        borderColor: success,
        color: expected
      })
    }
    expect(resolveLumenButtonColors(colors, 'success').color).toBe(expected)
  })

  it('draws outline actions on the surface inside the line and tints them with the brand while pressed', () => {
    for (const theme of [lumenLightTheme, lumenDarkTheme]) {
      const { colors } = theme
      const outline = { disabled: false, intent: 'outline', loading: false, pressed: false } as const

      expect(resolveLumenButtonColors(colors, 'outline')).toEqual({
        backgroundColor: colors.surface,
        borderColor: colors.line,
        color: colors.ink
      })
      expect(resolveLumenActionAppearance(theme, outline)).toMatchObject({
        backgroundColor: colors.surface,
        borderColor: colors.line,
        color: colors.ink,
        opacity: 1,
        shadow: {}
      })
      // Pressed: the border takes the brand at 48% and the label turns brand, without the press fade.
      expect(resolveLumenActionAppearance(theme, { ...outline, pressed: true })).toMatchObject({
        backgroundColor: colors.surface,
        borderColor: withLumenAlpha(colors.brand, 0.48),
        color: colors.brand,
        opacity: 1
      })
      expect(resolveLumenActionAppearance(theme, { ...outline, disabled: true })).toMatchObject(
        resolveLumenDisabledButtonColors(colors, 'outline')
      )
    }

    const { colors } = lumenLightTheme

    // Tone outline actions mix 55% of the tone into the line and label, like web tone outlines.
    expect(resolveLumenButtonColors(colors, 'outline', undefined, 'danger')).toEqual({
      backgroundColor: colors.surface,
      borderColor: mixLumenColors(colors.danger, colors.line, 0.55),
      color: mixLumenColors(colors.danger, colors.ink, 0.55)
    })
  })

  it('gives default Lumen secondary actions the brand-soft fill and keeps named themes on their fill', () => {
    const secondary = { disabled: false, intent: 'secondary', loading: false, pressed: false } as const

    for (const theme of [lumenLightTheme, lumenDarkTheme]) {
      const { colors } = theme

      expect(resolveLumenActionAppearance(theme, secondary)).toMatchObject({
        backgroundColor: colors.brandSoft,
        borderColor: 'transparent',
        color: colors.brand,
        opacity: 1
      })
      expect(resolveLumenActionAppearance(theme, { ...secondary, pressed: true })).toMatchObject({
        backgroundColor: mixLumenColors(colors.brand, colors.surface, 0.12),
        color: colors.brand,
        opacity: 1
      })
      // Loading keeps the palette and dims; tone and disabled actions keep their own colors.
      expect(resolveLumenActionAppearance(theme, { ...secondary, disabled: true, loading: true })).toMatchObject({
        backgroundColor: colors.brandSoft,
        opacity: 0.8
      })
      expect(resolveLumenActionAppearance(theme, { ...secondary, tone: 'danger' })).toMatchObject(
        resolveLumenButtonColors(colors, 'secondary', theme.appearance, 'danger')
      )
      expect(resolveLumenActionAppearance(theme, { ...secondary, disabled: true })).toMatchObject(
        resolveLumenDisabledButtonColors(colors, 'secondary')
      )
    }

    for (const theme of [
      createLumenTheme('light', { definition: luminousTheme }),
      createLumenTheme('dark', { definition: studioTheme }),
      createLumenTheme('light', { preset: 'glass' })
    ]) {
      expect(resolveLumenActionAppearance(theme, secondary)).toMatchObject({
        backgroundColor: theme.colors.surfaceMuted,
        color: theme.colors.ink
      })
      expect(resolveLumenActionAppearance(theme, { ...secondary, pressed: true }).opacity).toBe(0.84)
    }
  })

  it('repaints disabled actions with a neutral palette at full opacity', () => {
    const { colors } = lumenLightTheme
    const neutral = { backgroundColor: colors.surfaceMuted, borderColor: colors.line, color: colors.inkMuted }

    expect(resolveLumenDisabledButtonColors(colors, 'primary')).toEqual(neutral)
    expect(resolveLumenDisabledButtonColors(colors, 'quiet')).toEqual({
      backgroundColor: 'transparent',
      borderColor: 'transparent',
      color: colors.inkMuted
    })

    for (const intent of ['primary', 'secondary', 'danger', 'success'] as const) {
      expect(
        resolveLumenActionAppearance(lumenLightTheme, { disabled: true, intent, loading: false, pressed: false })
      ).toEqual({ ...neutral, opacity: 1, shadow: {} })
    }
  })

  it('raises primary actions, dims loading actions without repainting, and settles offset actions on press', () => {
    const primary = { disabled: false, intent: 'primary', loading: false, pressed: false } as const

    expect(resolveLumenActionAppearance(lumenLightTheme, primary)).toMatchObject({
      backgroundColor: lumenLightTheme.colors.brandSolid,
      opacity: 1,
      shadow: resolveLumenShadowStyle(lumenLightTheme, 'sm')
    })
    expect(resolveLumenActionAppearance(lumenLightTheme, { ...primary, intent: 'secondary' }).shadow).toEqual({})
    expect(resolveLumenActionAppearance(lumenLightTheme, { ...primary, pressed: true }).opacity).toBe(0.84)
    expect(resolveLumenActionAppearance(lumenLightTheme, { ...primary, disabled: true, loading: true })).toMatchObject({
      backgroundColor: lumenLightTheme.colors.brandSolid,
      opacity: 0.8
    })

    const signal = createLumenTheme('light', { definition: signalTheme })
    const outlined = resolveLumenActionAppearance(signal, { ...primary, intent: 'secondary' })

    expect(outlined.borderColor).toBe(signal.colors.line)
    expect(outlined.shadow).toEqual(resolveLumenShadowStyle(signal, 'sm'))
    expect(resolveLumenActionAppearance(signal, { ...primary, pressed: true }).shadow).toEqual({})
    expect(resolveLumenActionAppearance(signal, { ...primary, intent: 'quiet' }).shadow).toEqual({})
  })

  it('keeps touch targets and disabled feedback predictable', () => {
    expect(resolveLumenButtonSize(lumenLightTheme, 'sm').container.minHeight).toBe(36)
    expect(resolveLumenButtonSize(lumenLightTheme, 'md').container.minHeight).toBe(44)
    expect(resolveLumenButtonSize(lumenLightTheme, 'lg').container.minHeight).toBe(48)
    expect(resolveLumenControlMinHeight('sm')).toBe(36)
    expect(resolveLumenControlMinHeight('lg')).toBe(48)
    expect(resolveLumenButtonOpacity(true, false)).toBe(lumenControlMetrics.disabledOpacity)
    expect(resolveLumenButtonOpacity(false, true)).toBe(0.84)
    expect(resolveLumenIconSize('sm')).toBe(16)
    expect(resolveLumenIconSize('md')).toBe(20)
    expect(resolveLumenIconSize('lg')).toBe(24)
    expect(resolveLumenIconButtonSize('sm')).toEqual({ iconSize: 'sm', touchTarget: 44 })
    expect(resolveLumenIconButtonSize('lg')).toEqual({ iconSize: 'lg', touchTarget: 48 })
  })

  it('gives badges opaque tone surfaces and legible labels', () => {
    const { colors } = lumenLightTheme

    expect(resolveLumenBadgeColors(lumenLightTheme, 'neutral')).toEqual({
      backgroundColor: colors.surfaceMuted,
      borderColor: colors.line,
      color: colors.inkSoft
    })
    expect(resolveLumenBadgeColors(lumenLightTheme, 'danger')).toEqual({
      backgroundColor: '#FBF2F2',
      borderColor: '#CAA6AA',
      color: colors.danger
    })
    expect(resolveLumenBadgeColors(lumenLightTheme, 'success').color).toBe(
      mixLumenColors(colors.success, colors.ink, 0.65)
    )
    expect(resolveLumenBadgeColors(lumenLightTheme, 'warning').color).toBe(colors.ink)
    expect(resolveLumenBadgeColors(lumenLightTheme, 'accent').color).toBe(colors.accent)

    const branded = createLumenTheme('light', { appearance: { statusText: '#111111' } })

    expect(resolveLumenBadgeColors(branded, 'warning').color).toBe('#111111')
  })

  it('adds solid and outline badge variants while soft stays the default look', () => {
    const { colors } = lumenLightTheme

    for (const tone of ['neutral', 'accent', 'danger', 'success', 'warning'] as const) {
      expect(resolveLumenBadgeColors(lumenLightTheme, tone, 'soft')).toEqual(
        resolveLumenBadgeColors(lumenLightTheme, tone)
      )
    }

    // Web `.ui-badge--default` fills with brand-solid and an on-brand label.
    expect(resolveLumenBadgeColors(lumenLightTheme, 'neutral', 'solid')).toEqual({
      backgroundColor: colors.brandSolid,
      borderColor: colors.brandSolid,
      color: colors.onBrand
    })
    expect(resolveLumenBadgeColors(lumenLightTheme, 'danger', 'solid')).toEqual({
      backgroundColor: colors.danger,
      borderColor: colors.danger,
      color: colors.onDanger
    })
    expect(resolveLumenBadgeColors(lumenLightTheme, 'success', 'solid')).toMatchObject({
      backgroundColor: colors.success,
      color: resolveLumenButtonColors(colors, 'success').color
    })
    // Solid tone fills keep the on-brand label while it reaches 4.5:1, in both schemes.
    expect(resolveLumenBadgeColors(lumenLightTheme, 'warning', 'solid').color).toBe(colors.onBrand)
    expect(resolveLumenBadgeColors(lumenDarkTheme, 'warning', 'solid').color).toBe(lumenDarkTheme.colors.onBrand)

    // Web `.ui-badge--outline` keeps only the edge and the label.
    expect(resolveLumenBadgeColors(lumenLightTheme, 'neutral', 'outline')).toEqual({
      backgroundColor: 'transparent',
      borderColor: colors.line,
      color: colors.inkSoft
    })
    const softDanger = resolveLumenBadgeColors(lumenLightTheme, 'danger')

    expect(resolveLumenBadgeColors(lumenLightTheme, 'danger', 'outline')).toEqual({
      backgroundColor: 'transparent',
      borderColor: softDanger.borderColor,
      color: softDanger.color
    })
  })

  it('maps content and surfaces without platform-specific color literals', () => {
    expect(resolveLumenTextColor(lumenDarkTheme.colors, 'muted')).toBe(lumenDarkTheme.colors.inkMuted)
    expect(resolveLumenSurfaceColor(lumenDarkTheme, 'strong')).toBe(lumenDarkTheme.colors.surfaceStrong)
  })

  it('falls back to the token sans stack only on the web renderer', () => {
    const theme = createLumenTheme('light', { appearance: { androidFontFamily: 'Inter-Android', fontFamily: 'Inter' } })

    expect(resolveLumenFontFamilyStyle(theme, 'ios')).toEqual({ fontFamily: 'Inter' })
    expect(resolveLumenFontFamilyStyle(theme, 'android')).toEqual({ fontFamily: 'Inter-Android' })
    expect(resolveLumenFontFamilyStyle(theme, 'web')).toEqual({
      fontFamily: '"Inter", "Lumen Inter", ui-sans-serif, system-ui, sans-serif'
    })
  })

  it('keeps the system font when a theme declares no family', () => {
    const { appearance, ...systemFontTheme } = createLumenTheme('light', { fonts: 'bundled' })

    expect(appearance?.fontFamily).toBe('Inter')
    expect(resolveLumenFontFamilyStyle(systemFontTheme, 'web')).toEqual({})
  })
})

describe('Lumen React Native brand gradients', () => {
  const aura = createLumenTheme('light', { definition: auraTheme })
  const auraDark = createLumenTheme('dark', { definition: auraTheme })
  const gradient = { angle: 135, stops: auraTheme.brandGradient.light }
  const primary = { disabled: false, intent: 'primary', loading: false, pressed: false } as const

  it('fills only primary actions without a disabled palette, a tone or an ink fill', () => {
    expect(resolveLumenActionBrandGradient(aura, primary)).toEqual(gradient)
    expect(resolveLumenActionBrandGradient(auraDark, primary)).toEqual({
      angle: 135,
      stops: auraTheme.brandGradient.dark
    })

    for (const intent of ['secondary', 'outline', 'quiet', 'danger', 'success'] as const) {
      expect(resolveLumenActionBrandGradient(aura, { ...primary, intent })).toBeUndefined()
    }

    expect(resolveLumenActionBrandGradient(aura, { ...primary, disabled: true })).toBeUndefined()
    // Loading keeps the gradient, as the web loading button does, even when it is also disabled.
    expect(resolveLumenActionBrandGradient(aura, { ...primary, loading: true })).toEqual(gradient)
    expect(resolveLumenActionBrandGradient(aura, { ...primary, disabled: true, loading: true })).toEqual(gradient)
    expect(resolveLumenActionBrandGradient(aura, { ...primary, intent: 'secondary', loading: true })).toBeUndefined()
    expect(resolveLumenActionBrandGradient(aura, { ...primary, loading: true, tone: 'danger' })).toBeUndefined()
    expect(resolveLumenActionBrandGradient(aura, { ...primary, tone: 'danger' })).toBeUndefined()
    expect(resolveLumenActionBrandGradient(aura, { ...primary, tone: 'success' })).toBeUndefined()
    expect(
      resolveLumenActionBrandGradient(
        createLumenTheme('light', { definition: { ...auraTheme, inkActions: true } }),
        primary
      )
    ).toBeUndefined()
    expect(resolveLumenActionBrandGradient(lumenLightTheme, primary)).toBeUndefined()
  })

  it('runs the gradient under a transparent border and keeps it while pressed', () => {
    const resting = resolveLumenActionAppearance(aura, primary)

    expect(resting).toMatchObject({
      backgroundColor: aura.colors.brandSolid,
      borderColor: 'transparent',
      brandGradient: gradient,
      color: aura.colors.onBrand,
      opacity: 1,
      shadow: resolveLumenShadowStyle(aura, 'sm')
    })
    expect(resolveLumenActionAppearance(aura, { ...primary, pressed: true })).toMatchObject({
      backgroundColor: aura.colors.brandSolid,
      borderColor: 'transparent',
      brandGradient: gradient
    })
  })

  it('keeps the gradient under the loading fade', () => {
    const loading = resolveLumenActionAppearance(aura, { ...primary, disabled: true, loading: true })

    expect(loading).toMatchObject({
      backgroundColor: aura.colors.brandSolid,
      borderColor: 'transparent',
      brandGradient: gradient,
      color: aura.colors.onBrand,
      opacity: 0.8
    })
  })

  it('keeps disabled, tone and secondary actions on their solid palettes', () => {
    const disabled = resolveLumenActionAppearance(aura, { ...primary, disabled: true })
    const danger = resolveLumenActionAppearance(aura, { ...primary, tone: 'danger' })
    const secondary = resolveLumenActionAppearance(aura, { ...primary, intent: 'secondary' })

    expect(disabled).toMatchObject({ backgroundColor: aura.colors.surfaceMuted, borderColor: aura.colors.line })
    expect(danger).toMatchObject({ backgroundColor: aura.colors.danger, borderColor: aura.colors.danger })

    for (const appearance of [disabled, danger, secondary]) {
      expect(appearance).not.toHaveProperty('brandGradient')
    }

    expect(resolveLumenActionAppearance(lumenLightTheme, primary)).not.toHaveProperty('brandGradient')
  })

  it('keeps an offset outline visible over a gradient fill', () => {
    const outlined = createLumenTheme('light', {
      definition: { ...signalTheme, brandGradient: auraTheme.brandGradient }
    })
    const appearance = resolveLumenActionAppearance(outlined, primary)

    expect(appearance.borderColor).toBe(outlined.colors.line)
    expect(appearance.brandGradient).toEqual(gradient)
  })

  it('fills only solid neutral badges', () => {
    expect(resolveLumenBadgeBrandGradient(aura, 'neutral', 'solid')).toEqual(gradient)
    expect(resolveLumenBadgeBrandGradient(aura, 'neutral')).toBeUndefined()
    expect(resolveLumenBadgeBrandGradient(aura, 'neutral', 'outline')).toBeUndefined()

    for (const tone of ['accent', 'danger', 'success', 'warning'] as const) {
      expect(resolveLumenBadgeBrandGradient(aura, tone, 'solid')).toBeUndefined()
    }

    expect(resolveLumenBadgeBrandGradient(lumenLightTheme, 'neutral', 'solid')).toBeUndefined()
  })

  it('writes a CSS linear gradient with evenly spaced stops', () => {
    expect(resolveLumenGradientImage(gradient)).toBe(
      `linear-gradient(135deg, ${auraTheme.brandGradient.light.join(', ')})`
    )
    expect(resolveLumenGradientImage({ angle: -90, stops: ['#111111', '#222222'] })).toBe(
      'linear-gradient(-90deg, #111111, #222222)'
    )
    expect(resolveLumenGradientImage({ angle: 22.5, stops: ['#111111', '#111111'] })).toBe(
      'linear-gradient(22.5deg, #111111, #111111)'
    )
  })

  it('leaves the solid fill when the gradient cannot draw', () => {
    expect(resolveLumenGradientImage({ angle: 135, stops: ['#111111'] })).toBeUndefined()
    expect(resolveLumenGradientImage({ angle: 135, stops: [] })).toBeUndefined()
    expect(resolveLumenGradientImage({ angle: Number.NaN, stops: ['#111111', '#222222'] })).toBeUndefined()
    expect(
      resolveLumenGradientImage({ angle: Number.POSITIVE_INFINITY, stops: ['#111111', '#222222'] })
    ).toBeUndefined()
  })
})

describe('heading font family', () => {
  it("uses Paper's serif headings and every other theme's own family", () => {
    const paper = createLumenTheme('light', { definition: paperTheme })

    expect(resolveLumenHeadingFontFamilyStyle(paper, 'ios')).toEqual({ fontFamily: 'Georgia' })
    expect(resolveLumenHeadingFontFamilyStyle(paper, 'android')).toEqual({ fontFamily: 'serif' })
    expect(resolveLumenHeadingFontFamilyStyle(paper, 'web')).toEqual({ fontFamily: 'serif' })
    expect(resolveLumenHeadingFontFamilyStyle(lumenLightTheme, 'ios')).toEqual(
      resolveLumenFontFamilyStyle(lumenLightTheme, 'ios')
    )
    expect(resolveLumenHeadingFontFamilyStyle(lumenLightTheme, 'web')).toEqual(
      resolveLumenFontFamilyStyle(lumenLightTheme, 'web')
    )
  })
})
