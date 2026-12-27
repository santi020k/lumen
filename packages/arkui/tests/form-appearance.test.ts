import { describe, expect, test as it } from 'vitest'

import {
  type LumenFieldFrameOptions,
  type LumenFieldSetItem,
  LumenFieldSpan,
  LumenFieldVariant,
  LumenLabelPlacement,
  lumenFieldEdgeColor,
  lumenFieldFillColor,
  lumenFieldFrame,
  lumenFieldInsetColor,
  lumenFieldLabelBeside,
  lumenFieldLabelInside,
  lumenFieldLabelWidth,
  lumenFieldSetFill,
  lumenFieldSetRing,
  lumenFieldSetRows,
  lumenFieldSoftColor,
  lumenFieldUsesDefaultControl,
  lumenFieldWellColor,
  lumenFormActionsBeside,
  lumenFormSectionLayout,
  lumenSearchFieldFrame
} from '../src/main/ets/components/FormAppearance'
import { type LumenColorPalette, LumenColors, LumenRadius } from '../src/main/ets/tokens/Tokens.generated'

import { contrastRatio } from './color-contrast'

const transparent = '#00000000'
const palettes: LumenColorPalette[] = [LumenColors.light, LumenColors.dark]

const options = (overrides: Partial<LumenFieldFrameOptions> = {}): LumenFieldFrameOptions => ({
  variant: LumenFieldVariant.Outline,
  frameless: false,
  labelInside: false,
  invalid: false,
  focused: false,
  restBorder: LumenColors.light.line,
  minHeight: 44,
  horizontalPadding: 12,
  verticalPadding: 12,
  ...overrides
})

describe('lumenFieldFrame', () => {
  const colors = LumenColors.light

  it('keeps the default box exactly as it was', () => {
    expect(lumenFieldFrame(colors, options())).toEqual({
      background: colors.surface,
      sideColor: colors.line,
      topColor: colors.line,
      bottomColor: colors.line,
      sideWidth: 1,
      bottomWidth: 1,
      radius: LumenRadius.sm,
      minHeight: 44,
      horizontalPadding: 12,
      topPadding: 12,
      bottomPadding: 12
    })
    expect(lumenFieldFrame(colors, options({ focused: true }))).toMatchObject({
      sideColor: colors.brand,
      bottomColor: colors.brand
    })
    expect(lumenFieldFrame(colors, options({ focused: true, invalid: true }))).toMatchObject({
      sideColor: colors.danger,
      bottomColor: colors.danger
    })
  })

  it('keeps a full-strength bottom line on filled and underlined fields', () => {
    for (const palette of palettes) {
      const edge = lumenFieldEdgeColor(palette)
      const filled = lumenFieldFrame(palette, options({ variant: LumenFieldVariant.Filled }))
      const underline = lumenFieldFrame(palette, options({ variant: LumenFieldVariant.Underline }))

      expect(filled).toMatchObject({ sideColor: transparent, bottomColor: edge, bottomWidth: 1.5 })
      expect(underline).toMatchObject({
        background: transparent,
        bottomColor: edge,
        bottomWidth: 1.5,
        sideWidth: 0,
        radius: 0,
        horizontalPadding: 0
      })
      expect(contrastRatio(edge, filled.background)).toBeGreaterThanOrEqual(3)
      expect(contrastRatio(edge, palette.surface)).toBeGreaterThanOrEqual(3)
      expect(contrastRatio(edge, palette.canvas)).toBeGreaterThanOrEqual(3)
      expect(contrastRatio(palette.inkMuted, lumenFieldFillColor(palette))).toBeGreaterThanOrEqual(4.5)
    }
  })

  it('thickens the underline on focus without moving the value', () => {
    const rest = lumenFieldFrame(colors, options({ variant: LumenFieldVariant.Underline }))
    const focused = lumenFieldFrame(colors, options({ variant: LumenFieldVariant.Underline, focused: true }))

    expect(focused).toMatchObject({ bottomColor: colors.brand, bottomWidth: 3 })
    expect(focused.bottomWidth + focused.bottomPadding).toBe(rest.bottomWidth + rest.bottomPadding)
    expect(focused.topPadding).toBe(rest.topPadding)
  })

  it('hides the quiet edge only at rest', () => {
    const quiet = (overrides: Partial<LumenFieldFrameOptions>) =>
      lumenFieldFrame(colors, options({ variant: LumenFieldVariant.Quiet, ...overrides }))

    expect(quiet({})).toMatchObject({
      background: colors.surfaceMuted,
      sideColor: transparent,
      bottomColor: transparent,
      horizontalPadding: 8
    })
    expect(quiet({ focused: true })).toMatchObject({ sideColor: colors.brand, bottomColor: colors.brand })
    expect(quiet({ invalid: true })).toMatchObject({ sideColor: colors.danger, bottomColor: colors.danger })
  })

  it('rests a soft field on a brand tint with rounder corners and no edge', () => {
    const soft = (overrides: Partial<LumenFieldFrameOptions>) =>
      lumenFieldFrame(colors, options({ variant: LumenFieldVariant.Soft, ...overrides }))

    expect(soft({})).toMatchObject({
      background: lumenFieldSoftColor(colors),
      sideColor: transparent,
      topColor: transparent,
      bottomColor: transparent,
      radius: LumenRadius.md,
      horizontalPadding: 12
    })
    expect(LumenRadius.md).toBeGreaterThan(LumenRadius.sm)
    expect(soft({ focused: true })).toMatchObject({
      sideColor: colors.brand,
      topColor: colors.brand,
      bottomColor: colors.brand
    })
    expect(soft({ invalid: true })).toMatchObject({ sideColor: colors.danger, bottomColor: colors.danger })

    for (const palette of palettes) {
      const tint = lumenFieldSoftColor(palette)

      expect(tint).not.toBe(palette.surface)
      expect(contrastRatio(palette.ink, tint)).toBeGreaterThanOrEqual(4.5)
      expect(contrastRatio(palette.inkMuted, tint)).toBeGreaterThanOrEqual(3)
    }
  })

  it('keeps an inset field framed with a darker top edge at rest', () => {
    const inset = (overrides: Partial<LumenFieldFrameOptions>) =>
      lumenFieldFrame(colors, options({ variant: LumenFieldVariant.Inset, ...overrides }))

    expect(inset({})).toMatchObject({
      background: lumenFieldInsetColor(colors),
      sideColor: lumenFieldEdgeColor(colors),
      topColor: lumenFieldWellColor(colors),
      bottomColor: lumenFieldEdgeColor(colors),
      radius: LumenRadius.sm,
      horizontalPadding: 12
    })
    // Focus and errors draw one color all around, the well included.
    expect(inset({ focused: true })).toMatchObject({ sideColor: colors.brand, topColor: colors.brand })
    expect(inset({ invalid: true })).toMatchObject({ topColor: colors.danger, bottomColor: colors.danger })

    for (const palette of palettes) {
      const fill = lumenFieldInsetColor(palette)

      expect(contrastRatio(lumenFieldEdgeColor(palette), fill)).toBeGreaterThanOrEqual(3)
      // The well is a shade: darker than the edge in both schemes.
      expect(contrastRatio(lumenFieldWellColor(palette), '#FFFFFF')).toBeGreaterThan(
        contrastRatio(lumenFieldEdgeColor(palette), '#FFFFFF')
      )
      expect(contrastRatio(palette.ink, fill)).toBeGreaterThanOrEqual(4.5)
    }
  })

  it('keeps the top edge with the sides in every other look', () => {
    for (const variant of [
      LumenFieldVariant.Outline,
      LumenFieldVariant.Filled,
      LumenFieldVariant.Underline,
      LumenFieldVariant.Quiet,
      LumenFieldVariant.Soft
    ]) {
      for (const state of [{}, { focused: true }, { invalid: true }]) {
        const frame = lumenFieldFrame(colors, options({ variant, ...state }))

        expect(frame.topColor).toBe(frame.sideColor)
      }
    }
  })

  it('keeps the value still in every look and state', () => {
    for (const variant of [LumenFieldVariant.Soft, LumenFieldVariant.Inset]) {
      const rest = lumenFieldFrame(colors, options({ variant }))

      for (const state of [{ focused: true }, { invalid: true }, { focused: true, invalid: true }]) {
        const frame = lumenFieldFrame(colors, options({ variant, ...state }))

        expect(frame.topPadding).toBe(rest.topPadding)
        expect(frame.bottomPadding + frame.bottomWidth).toBe(rest.bottomPadding + rest.bottomWidth)
        expect(frame.horizontalPadding + frame.sideWidth).toBe(rest.horizontalPadding + rest.sideWidth)
      }
    }
  })

  it('shows focus and errors in every look', () => {
    for (const variant of [
      LumenFieldVariant.Outline,
      LumenFieldVariant.Filled,
      LumenFieldVariant.Underline,
      LumenFieldVariant.Quiet,
      LumenFieldVariant.Soft,
      LumenFieldVariant.Inset
    ]) {
      expect(lumenFieldFrame(colors, options({ variant, focused: true })).bottomColor).toBe(colors.brand)
      expect(lumenFieldFrame(colors, options({ variant, invalid: true })).bottomColor).toBe(colors.danger)
      expect(lumenFieldFrame(colors, options({ variant, invalid: true, focused: true })).bottomColor).toBe(
        colors.danger
      )
    }
  })

  it('leaves the frame to a surrounding set', () => {
    expect(lumenFieldFrame(colors, options({ frameless: true, invalid: true, focused: true }))).toMatchObject({
      background: transparent,
      sideWidth: 0,
      bottomWidth: 0,
      radius: 0,
      horizontalPadding: 12
    })
  })

  it('makes room for a label inside that grows with the text', () => {
    const frame = lumenFieldFrame(colors, options({ labelInside: true }))

    expect(frame).toMatchObject({ minHeight: 56, topPadding: '23fp', bottomPadding: 6 })
    expect(lumenFieldFrame(colors, options({ labelInside: true, minHeight: 104 })).minHeight).toBe(116)
  })
})

describe('lumenSearchFieldFrame', () => {
  const colors = LumenColors.light

  it('draws one frame around the search field in every look but the default', () => {
    expect(lumenSearchFieldFrame(colors, LumenFieldVariant.Outline, true)).toMatchObject({
      background: colors.surface,
      sideWidth: 0,
      bottomWidth: 0,
      radius: LumenRadius.sm,
      topPadding: 0,
      bottomPadding: 0
    })
    expect(lumenSearchFieldFrame(colors, LumenFieldVariant.Filled, false)).toMatchObject({
      background: lumenFieldFillColor(colors),
      bottomWidth: 1.5
    })
    expect(lumenSearchFieldFrame(colors, LumenFieldVariant.Underline, true)).toMatchObject({
      bottomColor: colors.brand,
      bottomWidth: 3,
      bottomPadding: 0,
      horizontalPadding: 0
    })
    expect(lumenSearchFieldFrame(colors, LumenFieldVariant.Underline, false).bottomPadding).toBe(1.5)
    expect(lumenSearchFieldFrame(colors, LumenFieldVariant.Soft, false)).toMatchObject({
      background: lumenFieldSoftColor(colors),
      sideColor: transparent,
      radius: LumenRadius.md
    })
    expect(lumenSearchFieldFrame(colors, LumenFieldVariant.Inset, false)).toMatchObject({
      background: lumenFieldInsetColor(colors),
      topColor: lumenFieldWellColor(colors)
    })
  })
})

describe('label placement', () => {
  it('moves only a visible label inside the frame', () => {
    expect(lumenFieldLabelInside('Name', LumenLabelPlacement.Inside, false)).toBe(true)
    expect(lumenFieldLabelInside('Name', LumenLabelPlacement.Start, true)).toBe(true)
    expect(lumenFieldLabelInside('Name', LumenLabelPlacement.Top, false)).toBe(false)
    expect(lumenFieldLabelInside('  ', LumenLabelPlacement.Inside, true)).toBe(false)
  })

  it('returns to a label on top in narrow layouts and at large text sizes', () => {
    expect(lumenFieldLabelBeside(400, 1)).toBe(true)
    expect(lumenFieldLabelBeside(399, 1)).toBe(false)
    expect(lumenFieldLabelBeside(800, 1.5)).toBe(false)
    expect(lumenFieldLabelBeside(Number.NaN, 1)).toBe(false)
    expect(lumenFieldLabelBeside(800, Number.NaN)).toBe(false)
  })

  it('bounds the label column', () => {
    expect(lumenFieldLabelWidth(200)).toBe(96)
    expect(lumenFieldLabelWidth(400)).toBe(120)
    expect(lumenFieldLabelWidth(2000)).toBe(160)
    expect(lumenFieldLabelWidth(Number.NaN)).toBe(96)
  })

  it('keeps the standard button only for the default look', () => {
    expect(lumenFieldUsesDefaultControl(LumenFieldVariant.Outline, false, false)).toBe(true)
    expect(lumenFieldUsesDefaultControl(LumenFieldVariant.Filled, false, false)).toBe(false)
    expect(lumenFieldUsesDefaultControl(LumenFieldVariant.Soft, false, false)).toBe(false)
    expect(lumenFieldUsesDefaultControl(LumenFieldVariant.Inset, false, false)).toBe(false)
    expect(lumenFieldUsesDefaultControl(LumenFieldVariant.Outline, true, false)).toBe(false)
    expect(lumenFieldUsesDefaultControl(LumenFieldVariant.Outline, false, true)).toBe(false)
  })
})

describe('field sets', () => {
  const colors = LumenColors.light
  const fields: LumenFieldSetItem[] = [
    { id: 'street' },
    { id: 'city', span: LumenFieldSpan.Half },
    { id: 'postcode', span: LumenFieldSpan.Half },
    { id: 'expiry', span: LumenFieldSpan.Third },
    { id: 'code', span: LumenFieldSpan.Third }
  ]
  const summary = (width: number, fontScale: number) =>
    lumenFieldSetRows(fields, width, fontScale).map(row => row.cells.map(cell => `${cell.field.id}:${cell.units}`))

  it('packs spans into rows and reports the empty end of a row', () => {
    expect(summary(360, 1)).toEqual([['street:6'], ['city:3', 'postcode:3'], ['expiry:2', 'code:2']])
    expect(lumenFieldSetRows(fields, 360, 1).map(row => row.remainder)).toEqual([0, 0, 2])
  })

  it('keeps spans until the set is measured, then stacks them when narrow or at large text sizes', () => {
    const stacked = fields.map(field => [`${field.id}:6`])

    expect(summary(0, 1)).toEqual(summary(360, 1))
    expect(summary(279, 1)).toEqual(stacked)
    expect(summary(360, 1.5)).toEqual(stacked)
  })

  it('gives every row its own key and a new key when its layout changes', () => {
    const wide = lumenFieldSetRows(fields, 360, 1).map(row => row.key)

    expect(new Set(wide).size).toBe(wide.length)
    expect(lumenFieldSetRows(fields.slice(1, 2), 200, 1)[0]?.key).not.toBe(
      lumenFieldSetRows(fields.slice(1, 2), 360, 1)[0]?.key
    )
  })

  it('rejects ambiguous fields', () => {
    expect(() => lumenFieldSetRows([{ id: ' ' }], 360, 1)).toThrow(RangeError)
    expect(() => lumenFieldSetRows([{ id: 'city' }, { id: 'city' }], 360, 1)).toThrow(RangeError)
    expect(lumenFieldSetRows([], 360, 1)).toEqual([])
  })

  it('rings the focused or invalid cell without moving its content', () => {
    const rest = lumenFieldSetRing(colors, false, false)
    const focused = lumenFieldSetRing(colors, false, true)
    const invalid = lumenFieldSetRing(colors, true, false)

    expect(rest.color).toBe(transparent)
    expect(focused).toMatchObject({ color: colors.brand, width: 2 })
    expect(invalid).toMatchObject({ color: colors.danger, width: 1.5 })
    expect(lumenFieldSetRing(colors, true, true)).toMatchObject({ color: colors.danger, width: 2 })
    expect(new Set([rest, focused, invalid].map(ring => ring.width + ring.inset)).size).toBe(1)
  })

  it('tints only the sets of tinted looks', () => {
    expect(lumenFieldSetFill(colors, LumenFieldVariant.Filled)).toBe(lumenFieldFillColor(colors))
    expect(lumenFieldSetFill(colors, LumenFieldVariant.Soft)).toBe(lumenFieldSoftColor(colors))
    expect(lumenFieldSetFill(colors, LumenFieldVariant.Inset)).toBe(lumenFieldInsetColor(colors))
    expect(lumenFieldSetFill(colors, LumenFieldVariant.Quiet)).toBe(colors.surface)
    expect(lumenFieldSetFill(colors, LumenFieldVariant.Underline)).toBe(colors.surface)
    expect(lumenFieldSetFill(colors, LumenFieldVariant.Outline)).toBe(colors.surface)
  })
})

describe('form layout', () => {
  it('puts the section text beside the fields from 640 vp in a 5 to 8 split', () => {
    expect(lumenFormSectionLayout(640, 1)).toEqual({ beside: true, headerWidth: 231 })
    expect(lumenFormSectionLayout(639, 1).beside).toBe(false)
    expect(lumenFormSectionLayout(1200, 1.5).beside).toBe(false)
    expect(lumenFormSectionLayout(Number.NaN, 1).beside).toBe(false)
  })

  it('stacks the status over the buttons in narrow layouts', () => {
    expect(lumenFormActionsBeside(400, 1)).toBe(true)
    expect(lumenFormActionsBeside(320, 1)).toBe(false)
  })
})
