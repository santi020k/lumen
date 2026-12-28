import { describe, expect, test as it } from 'vitest'

import { resolveLumenToggleButtonEdge, resolveLumenToggleGroupFrame } from './everyday-recipes.js'
import { resolveLumenTextFieldVariant } from './form-look-recipes.js'
import { lumenSwitchMetrics, resolveLumenSwitchGlyphColor, resolveLumenSwitchMetrics } from './form-recipes.js'
import {
  resolveLumenRatingGlyphColor,
  resolveLumenRatingNumber,
  resolveLumenRatingStarColor
} from './rating-recipes.js'
import { mixLumenColors } from './recipes.js'
import {
  resolveLumenCheckboxBox,
  resolveLumenCheckboxBoxAppearance,
  resolveLumenRadioIndicator,
  resolveLumenRadioRowStyle,
  resolveLumenSegmentMetrics,
  resolveLumenTabAppearance,
  resolveLumenTabItemAppearance,
  resolveLumenTabListAppearance
} from './selection-recipes.js'
import { createLumenTheme } from './theme.js'
import { resolveLumenSliderAppearanceStep, resolveLumenSliderTicks, resolveLumenSliderValue } from './value-recipes.js'

const theme = createLumenTheme('light')
const { colors } = theme

describe('checkbox appearances', () => {
  it('keeps the solid box identical to the default checkbox', () => {
    for (const marked of [false, true]) {
      expect(resolveLumenCheckboxBoxAppearance(theme, 'solid', marked, false)).toEqual({
        ...resolveLumenCheckboxBox(theme, marked),
        markColor: colors.onBrand,
        markSize: 12,
        size: 18
      })
    }
  })

  it('draws a strong ink-muted edge on enabled empty boxes and keeps the line when disabled', () => {
    for (const appearance of [
      'solid',
      'tinted',
      'outlined',
      'compact',
      'rounded',
      'circular',
      'card',
      'descriptive'
    ] as const) {
      expect(resolveLumenCheckboxBoxAppearance(theme, appearance, false, false).borderColor).toBe(colors.inkMuted)
      expect(resolveLumenCheckboxBoxAppearance(theme, appearance, false, true).borderColor).toBe(colors.line)
    }
  })

  it('keeps the mark of a disabled mixed or checked box', () => {
    expect(resolveLumenCheckboxBoxAppearance(theme, 'tinted', true, true)).toMatchObject({
      backgroundColor: colors.brandSoft,
      markColor: colors.brand
    })
    expect(resolveLumenCheckboxBoxAppearance(theme, 'outlined', true, false)).toMatchObject({
      backgroundColor: colors.surface,
      borderColor: colors.brandSolid,
      markColor: colors.brand
    })
  })

  it('draws a smaller compact box', () => {
    expect(resolveLumenCheckboxBoxAppearance(theme, 'compact', true, false)).toEqual({
      backgroundColor: colors.brandSolid,
      borderColor: colors.brandSolid,
      markColor: colors.onBrand,
      markSize: 10,
      size: 16
    })
  })
})

describe('radio appearances', () => {
  it('keeps the default ring and fills the solid ring with an on-brand dot', () => {
    expect(resolveLumenRadioIndicator(theme, 'ring', true)).toEqual({
      backgroundColor: 'transparent',
      borderColor: colors.brandSolid,
      dotColor: colors.brandSolid
    })
    expect(resolveLumenRadioIndicator(theme, 'solid', true)).toEqual({
      backgroundColor: colors.brandSolid,
      borderColor: colors.brandSolid,
      dotColor: colors.onBrand
    })
    for (const appearance of ['ring', 'solid', 'trailing', 'row', 'tile', 'icon', 'horizontal'] as const) {
      expect(resolveLumenRadioIndicator(theme, appearance, false).borderColor).toBe(colors.inkSoft)
    }
  })

  it('tints the selected row', () => {
    expect(resolveLumenRadioRowStyle(theme, true)).toMatchObject({
      backgroundColor: colors.brandSoft,
      borderColor: colors.brandSolid
    })
    expect(resolveLumenRadioRowStyle(theme, false)).toMatchObject({
      backgroundColor: colors.surface,
      borderColor: colors.line
    })
  })
})

describe('tabs appearances', () => {
  it('keeps the track look by default', () => {
    expect(resolveLumenTabListAppearance(theme, 'track')).toMatchObject({
      backgroundColor: colors.surfaceMuted,
      borderBottomWidth: 0
    })
    expect(resolveLumenTabItemAppearance(theme, 'track', true)).toEqual({
      ...resolveLumenTabAppearance(theme, true),
      borderRadius: theme.radii.sm,
      indicatorColor: 'transparent'
    })
  })

  it('marks the selected underline tab with the brand line', () => {
    expect(resolveLumenTabListAppearance(theme, 'underline')).toMatchObject({
      backgroundColor: 'transparent',
      borderBottomColor: colors.line
    })
    expect(resolveLumenTabItemAppearance(theme, 'underline', true).indicatorColor).toBe(colors.brand)
    expect(resolveLumenTabItemAppearance(theme, 'underline', false).indicatorColor).toBe('transparent')
  })

  it('puts the selected pill tab on the soft brand', () => {
    expect(resolveLumenTabItemAppearance(theme, 'pill', true)).toMatchObject({
      backgroundColor: colors.brandSoft,
      borderRadius: theme.radii.full,
      color: colors.brand
    })
  })
})

describe('segmented control appearances', () => {
  it('keeps the standard segment metrics and a 44pt target for every appearance', () => {
    expect(resolveLumenSegmentMetrics(theme, undefined)).toEqual(resolveLumenSegmentMetrics(theme, 'fill'))
    expect(resolveLumenSegmentMetrics(theme, undefined)).toMatchObject({ paddingHorizontal: 14, paddingVertical: 6 })

    for (const appearance of [undefined, 'compact', 'fill', 'icons'] as const) {
      const metrics = resolveLumenSegmentMetrics(theme, appearance)
      const height = metrics.lineHeight + metrics.paddingVertical * 2

      expect(height + metrics.hitSlop.top + metrics.hitSlop.bottom).toBeGreaterThanOrEqual(44)
    }
  })
})

describe('toggle appearances', () => {
  it('keeps the standard switch metrics and draws a glyph only for the icon switch', () => {
    expect(resolveLumenSwitchMetrics('standard')).toEqual({ glyph: 0, ...lumenSwitchMetrics })
    expect(resolveLumenSwitchMetrics('compact').glyph).toBe(0)
    expect(resolveLumenSwitchMetrics('icon').glyph).toBeGreaterThan(0)
    expect(resolveLumenSwitchGlyphColor(theme, true)).toBe(colors.brandSolid)
    expect(resolveLumenSwitchGlyphColor(theme, false)).toBe(colors.surfaceStrong)
  })
})

describe('toggle group appearances', () => {
  it('keeps the connected frame and edges', () => {
    expect(resolveLumenToggleGroupFrame(theme, 'connected')).toMatchObject({
      borderColor: colors.line,
      borderRadius: theme.radii.md,
      padding: 4
    })
    expect(resolveLumenToggleButtonEdge(theme, 'connected', false)).toBe('transparent')
    expect(resolveLumenToggleButtonEdge(theme, 'connected', true)).toBe(
      mixLumenColors(colors.brand, colors.surface, 0.28)
    )
  })

  it('separates buttons with their own edges and rounds pill groups', () => {
    expect(resolveLumenToggleGroupFrame(theme, 'separated')).not.toHaveProperty('borderWidth')
    expect(resolveLumenToggleButtonEdge(theme, 'separated', false)).toBe(colors.line)
    expect(resolveLumenToggleGroupFrame(theme, 'pill').borderRadius).toBe(theme.radii.full)
  })
})

describe('slider appearances', () => {
  it('keeps the requested step for continuous and labeled sliders', () => {
    expect(resolveLumenSliderAppearanceStep('continuous', 0, 100, undefined)).toBeUndefined()
    expect(resolveLumenSliderAppearanceStep('labeled', 0, 100, 5)).toBe(5)
  })

  it('reuses an explicit step and falls back to ten steps for stepped sliders', () => {
    expect(resolveLumenSliderAppearanceStep('stepped', 0, 100, 25)).toBe(25)
    expect(resolveLumenSliderAppearanceStep('stepped', 0, 100, undefined)).toBe(10)
    expect(resolveLumenSliderAppearanceStep('stepped', 0, 100, Number.NaN)).toBe(10)
    expect(resolveLumenSliderAppearanceStep('stepped', 5, 5, undefined)).toBeUndefined()

    const resolved = resolveLumenSliderValue(37, 0, 100, resolveLumenSliderAppearanceStep('stepped', 0, 100, undefined))

    expect(resolved.value).toBe(40)
    expect(resolveLumenSliderTicks(resolved, true)).toHaveLength(9)
  })
})

describe('rating appearances', () => {
  it('keeps star colors and fills hearts with the danger tone', () => {
    for (const active of [false, true]) {
      expect(resolveLumenRatingGlyphColor(colors, 'stars', active)).toBe(resolveLumenRatingStarColor(colors, active))
    }

    expect(resolveLumenRatingGlyphColor(colors, 'hearts', true)).toBe(colors.danger)
    expect(resolveLumenRatingGlyphColor(colors, 'hearts', false)).toBe(colors.line)
  })

  it('fills only the chosen number', () => {
    expect(resolveLumenRatingNumber(theme, true)).toEqual({
      backgroundColor: colors.brandSolid,
      borderColor: colors.brandSolid,
      color: colors.onBrand
    })
    expect(resolveLumenRatingNumber(theme, false).backgroundColor).toBe(colors.surface)
  })
})

describe('text field appearances', () => {
  it('keeps the form look when unset and maps each appearance to a shared field look', () => {
    expect(resolveLumenTextFieldVariant(undefined, 'outline')).toBe('outline')
    expect(resolveLumenTextFieldVariant(undefined, 'soft')).toBe('soft')
    expect(resolveLumenTextFieldVariant('outlined', 'filled')).toBe('outline')
    expect(resolveLumenTextFieldVariant('filled', 'outline')).toBe('filled')
    expect(resolveLumenTextFieldVariant('minimal', 'outline')).toBe('underline')
  })
})
