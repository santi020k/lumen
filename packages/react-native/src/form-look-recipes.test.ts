import type { LumenFieldVariant } from '@santi020k/lumen-core/form-appearance'
import { describe, expect, test as it } from 'vitest'

import {
  isLumenFieldSetStacked,
  isLumenFormLayoutWide,
  type LumenFieldLook,
  lumenFieldLabelMetrics,
  resolveLumenFieldCaptionStyle,
  resolveLumenFieldCellRing,
  resolveLumenFieldEdge,
  resolveLumenFieldFill,
  resolveLumenFieldFrame,
  resolveLumenFieldSpanStyle,
  resolveLumenInsideLabelSpace
} from './form-look-recipes.js'
import { resolveLumenOTPCellAppearance, resolveLumenOTPCellLook } from './otp-recipes.js'
import { type LumenFieldState, mixLumenColors, resolveLumenFieldChrome } from './recipes.js'
import { createLumenTheme, lumenDarkTheme, lumenLightTheme } from './theme.js'

const { colors } = lumenLightTheme
const rest: LumenFieldState = { disabled: false, focused: false, invalid: false, readOnly: false }

const states: readonly LumenFieldState[] = [
  rest,
  { ...rest, focused: true },
  { ...rest, invalid: true },
  { ...rest, focused: true, invalid: true },
  { ...rest, readOnly: true },
  { ...rest, disabled: true }
]

const look = (variant: LumenFieldVariant, overrides: Partial<LumenFieldLook> = {}): LumenFieldLook => ({
  grouped: false,
  increasedContrast: false,
  variant,
  ...overrides
})

describe('field looks', () => {
  it('keeps the outline look identical to the field chrome in every state and scheme', () => {
    for (const theme of [lumenLightTheme, lumenDarkTheme]) {
      for (const state of states) {
        const { color, ...chrome } = resolveLumenFieldChrome(theme, state)
        const frame = resolveLumenFieldFrame(theme, state, look('outline', { increasedContrast: true }))

        expect(frame).toEqual({
          bottomEdge: 1,
          color,
          container: { ...chrome, borderRadius: theme.radii.sm, borderWidth: 1 },
          inset: theme.spacing.md,
          prefixGap: theme.spacing.sm
        })
      }
    }
  })

  it('mixes the resting edge and the filled tint like the web looks', () => {
    expect(resolveLumenFieldEdge(colors)).toBe(mixLumenColors(colors.inkMuted, colors.line, 0.7))
    expect(resolveLumenFieldFill(colors)).toBe(mixLumenColors(colors.surfaceStrong, colors.surfaceMuted, 0.62))
  })

  it('draws a filled field as a tint over a full-strength bottom line', () => {
    expect(resolveLumenFieldFrame(lumenLightTheme, rest, look('filled')).container).toEqual({
      backgroundColor: resolveLumenFieldFill(colors),
      borderBottomColor: resolveLumenFieldEdge(colors),
      borderBottomWidth: 1.5,
      borderColor: 'transparent',
      borderRadius: lumenLightTheme.radii.sm,
      borderWidth: 1,
      boxShadow: []
    })
  })

  it('leaves the bottom line off disabled and read-only filled fields', () => {
    for (const state of [
      { ...rest, disabled: true },
      { ...rest, readOnly: true }
    ]) {
      const { container } = resolveLumenFieldFrame(lumenLightTheme, state, look('filled'))

      expect(container).toMatchObject({ backgroundColor: colors.surfaceMuted, borderColor: 'transparent' })
      expect(container).not.toHaveProperty('borderBottomColor')
    }
  })

  it('shows the normal edge and ring on focused and invalid filled and quiet fields', () => {
    for (const variant of ['filled', 'quiet'] as const) {
      const focused = { ...rest, focused: true }
      const invalid = { ...rest, invalid: true }
      const focusedChrome = resolveLumenFieldChrome(lumenLightTheme, focused)

      expect(resolveLumenFieldFrame(lumenLightTheme, focused, look(variant)).container).toMatchObject({
        borderColor: colors.brand,
        boxShadow: focusedChrome.boxShadow
      })
      expect(resolveLumenFieldFrame(lumenLightTheme, invalid, look(variant)).container).toMatchObject({
        borderColor: resolveLumenFieldChrome(lumenLightTheme, invalid).borderColor,
        boxShadow: []
      })
    }
  })

  it('keeps soft fields rounded and inset fields recessed without hiding state feedback', () => {
    for (const theme of [lumenLightTheme, lumenDarkTheme]) {
      const frame = (variant: LumenFieldVariant, state = rest) =>
        resolveLumenFieldFrame(theme, state, look(variant)).container

      expect(frame('soft')).toMatchObject({
        borderColor: 'transparent',
        borderRadius: theme.radii.md,
        backgroundColor: resolveLumenFieldFill(theme.colors)
      })
      expect(frame('soft')).not.toHaveProperty('borderBottomWidth')
      expect(frame('inset').boxShadow[0]).toMatchObject({ inset: true })
      for (const variant of ['soft', 'inset'] as const) {
        expect(frame(variant, { ...rest, focused: true }).boxShadow).toEqual(
          frame('outline', { ...rest, focused: true }).boxShadow
        )
        expect(frame(variant, { ...rest, invalid: true }).borderColor).toBe(
          frame('outline', { ...rest, invalid: true }).borderColor
        )
        expect(frame(variant, { ...rest, disabled: true }).boxShadow).toEqual([])
        const cell = resolveLumenOTPCellLook(theme, { active: false, disabled: false, invalid: false }, variant)
        expect(cell).not.toHaveProperty('borderBottomWidth')
      }
    }
  })

  it('keeps the filled line width in every state so focus never moves the text', () => {
    const widths = states.map(state => resolveLumenFieldFrame(lumenLightTheme, state, look('filled')).bottomEdge)

    expect(new Set(widths)).toEqual(new Set([1.5]))
  })

  it('reduces an underline field to its line and thickens it on focus', () => {
    const resting = resolveLumenFieldFrame(lumenLightTheme, rest, look('underline'))
    const focused = resolveLumenFieldFrame(lumenLightTheme, { ...rest, focused: true }, look('underline'))
    const invalid = resolveLumenFieldFrame(
      lumenLightTheme,
      { ...rest, focused: true, invalid: true },
      look('underline')
    )

    expect(resting.container).toEqual({
      backgroundColor: 'transparent',
      borderBottomWidth: 1.5,
      borderColor: resolveLumenFieldEdge(colors),
      borderRadius: 0,
      borderWidth: 0,
      boxShadow: []
    })
    expect(resting).toMatchObject({ inset: 0, prefixGap: 12 })
    expect(focused.container.borderColor).toBe(colors.brand)
    expect(focused.container.boxShadow).toEqual([
      { blurRadius: 0, color: colors.brand, offsetX: 0, offsetY: 1.5, spreadDistance: 0 }
    ])
    expect(invalid.container.borderColor).toBe(colors.danger)
  })

  it('rests a quiet field on the muted fill with tighter insets and no visible edge', () => {
    const frame = resolveLumenFieldFrame(lumenLightTheme, rest, look('quiet'))

    expect(frame.container).toMatchObject({ backgroundColor: colors.surfaceMuted, borderColor: 'transparent' })
    expect(frame.inset).toBe(8)
  })

  it('draws the whole border of filled and quiet fields with increased contrast', () => {
    for (const variant of ['filled', 'quiet'] as const) {
      const { container } = resolveLumenFieldFrame(lumenLightTheme, rest, look(variant, { increasedContrast: true }))

      expect(container.borderColor).toBe(resolveLumenFieldEdge(colors))
    }
  })

  it('draws no frame of its own inside a joined frame, whatever its look', () => {
    for (const variant of ['outline', 'filled', 'underline', 'quiet'] as const) {
      const frame = resolveLumenFieldFrame(
        lumenLightTheme,
        { ...rest, focused: true, invalid: true },
        look(variant, { grouped: true })
      )

      expect(frame.container).toMatchObject({
        backgroundColor: 'transparent',
        borderColor: 'transparent',
        borderRadius: 0,
        borderWidth: 0,
        boxShadow: []
      })
      expect(frame).toMatchObject({ bottomEdge: 0, inset: lumenLightTheme.spacing.md })
    }
  })

  it('follows a theme with thicker control borders', () => {
    const theme = createLumenTheme('light', { appearance: { controlBorderWidth: 2 } })

    expect(resolveLumenFieldFrame(theme, rest, look('outline')).container.borderWidth).toBe(2)
    expect(resolveLumenFieldFrame(theme, rest, look('filled')).bottomEdge).toBe(2)
  })
})

describe('field labels and layout', () => {
  it('sets inside labels in caption size and reserves room for the scaled text', () => {
    const caption = resolveLumenFieldCaptionStyle(lumenLightTheme)

    expect(caption).toMatchObject({
      color: colors.inkMuted,
      fontSize: lumenLightTheme.fontSizes.xs,
      fontWeight: '500'
    })
    expect(resolveLumenInsideLabelSpace(lumenLightTheme, 1).paddingTop).toBeCloseTo(8 + caption.lineHeight)
    expect(resolveLumenInsideLabelSpace(lumenLightTheme, 2).paddingTop).toBeCloseTo(8 + caption.lineHeight * 2)
    expect(lumenFieldLabelMetrics.insideMinHeight).toBe(56)
  })

  it('puts labels and sections beside their fields only with room and regular text', () => {
    expect(isLumenFormLayoutWide(400, 400, 1)).toBe(true)
    expect(isLumenFormLayoutWide(399, 400, 1)).toBe(false)
    expect(isLumenFormLayoutWide(800, 400, 1.5)).toBe(false)
    expect(isLumenFormLayoutWide(Number.NaN, 400, 1)).toBe(false)
  })

  it('shares rows of a joined frame by span and stacks them when narrow or at large text sizes', () => {
    expect(resolveLumenFieldSpanStyle('half', false)).toEqual({ flexBasis: '49%', flexGrow: 3, flexShrink: 1 })
    expect(resolveLumenFieldSpanStyle('third', false)).toEqual({ flexBasis: '32%', flexGrow: 2, flexShrink: 1 })
    expect(resolveLumenFieldSpanStyle('third', true)).toEqual(resolveLumenFieldSpanStyle('full', false))
    expect(isLumenFieldSetStacked(null, 1)).toBe(false)
    expect(isLumenFieldSetStacked(320, 1)).toBe(false)
    expect(isLumenFieldSetStacked(240, 1)).toBe(true)
    expect(isLumenFieldSetStacked(600, 2)).toBe(true)
  })

  it('rings a joined cell for focus and errors', () => {
    expect(resolveLumenFieldCellRing(lumenLightTheme, { focused: false, invalid: false })).toBeNull()
    expect(resolveLumenFieldCellRing(lumenLightTheme, { focused: true, invalid: false })).toEqual({
      borderColor: colors.brand,
      borderWidth: 2
    })
    expect(resolveLumenFieldCellRing(lumenLightTheme, { focused: false, invalid: true })).toEqual({
      borderColor: colors.danger,
      borderWidth: 1.5
    })
    expect(resolveLumenFieldCellRing(lumenLightTheme, { focused: true, invalid: true })).toEqual({
      borderColor: colors.danger,
      borderWidth: 2
    })
  })
})

describe('one-time-code cells', () => {
  const cell = { active: false, disabled: false, invalid: false }

  it('changes nothing in the outline look', () => {
    expect(resolveLumenOTPCellLook(lumenLightTheme, cell, 'outline')).toBeNull()
  })

  it('keeps a visible edge on every empty cell', () => {
    const edge = resolveLumenFieldEdge(colors)

    for (const variant of ['filled', 'quiet', 'underline'] as const) {
      expect(resolveLumenOTPCellLook(lumenLightTheme, cell, variant)).toMatchObject({ borderColor: edge })
    }

    expect(resolveLumenOTPCellLook(lumenLightTheme, cell, 'underline')).toMatchObject({
      borderBottomWidth: 1.5,
      borderWidth: 0
    })
  })

  it('leaves the focus and error edges to the cell in every look', () => {
    const active = { ...cell, active: true }

    expect(resolveLumenOTPCellLook(lumenLightTheme, active, 'filled')).not.toHaveProperty('borderColor')
    expect(resolveLumenOTPCellLook(lumenLightTheme, { ...cell, invalid: true }, 'quiet')).not.toHaveProperty(
      'borderColor'
    )
    expect(resolveLumenOTPCellAppearance(lumenLightTheme, active).borderColor).toBe(colors.brand)
  })
})
