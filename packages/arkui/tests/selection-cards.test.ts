import { describe, expect, test as it } from 'vitest'

import type { LumenFormOption } from '../src/main/ets/components/FormControls'
import {
  LumenSelectionCardLayout,
  LumenSelectionCardVariant,
  lumenCheckboxGroupProposal,
  lumenSelectionCardColors,
  lumenSelectionCardDimension,
  lumenSelectionCardInset,
  lumenSelectionCardLayout,
  lumenSelectionCardRegion,
  lumenSelectionCardShouldNotify
} from '../src/main/ets/components/SelectionCards'
import { LumenColors } from '../src/main/ets/tokens/Tokens.generated'
import { contrastRatio } from './color-contrast'

const transparent = '#00000000'

const options: LumenFormOption[] = [
  { value: 'one', label: 'One' },
  { value: 'two', label: 'Two', disabled: true }
]

describe('checkbox groups', () => {
  it('preserves unknown selected IDs and the source state when toggling a visible option', () => {
    const selected = ['unknown', 'one']
    expect(lumenCheckboxGroupProposal(selected, options, 'one', false, false, false)).toEqual(['unknown'])
    expect(lumenCheckboxGroupProposal(['unknown'], options, 'one', true, false, false)).toEqual(['unknown', 'one'])
    expect(selected).toEqual(['unknown', 'one'])
  })

  it('ignores native synchronization and unavailable mutations', () => {
    expect(lumenCheckboxGroupProposal(['one'], options, 'one', true, false, false)).toBeUndefined()
    expect(lumenCheckboxGroupProposal([], options, 'missing', true, false, false)).toBeUndefined()
    expect(lumenCheckboxGroupProposal([], options, 'two', true, false, false)).toBeUndefined()
    expect(lumenCheckboxGroupProposal([], options, 'one', true, true, false)).toBeUndefined()
    expect(lumenCheckboxGroupProposal([], options, 'one', true, false, true)).toBeUndefined()
    expect(() =>
      lumenCheckboxGroupProposal(
        [],
        [options[0] ?? { value: '', label: '' }, options[0] ?? { value: '', label: '' }],
        'one',
        true,
        false,
        false
      )
    ).toThrow(RangeError)
  })
})

describe('native selection cards', () => {
  it('notifies once only for editable state changes', () => {
    expect(lumenSelectionCardShouldNotify(false, true, false, false)).toBe(true)
    expect(lumenSelectionCardShouldNotify(true, true, false, false)).toBe(false)
    expect(lumenSelectionCardShouldNotify(false, true, true, false)).toBe(false)
    expect(lumenSelectionCardShouldNotify(false, true, false, true)).toBe(false)
  })

  it('keeps measured hit regions at least 44 vp, including malformed initial sizes', () => {
    expect(lumenSelectionCardDimension(20)).toBe(44)
    expect(lumenSelectionCardDimension(280)).toBe(280)
    expect(lumenSelectionCardDimension(Number.NaN)).toBe(44)
    expect(lumenSelectionCardDimension(Number.POSITIVE_INFINITY)).toBe(44)
  })

  it('keeps selected, invalid, focused, and disabled styles independent', () => {
    const colors = LumenColors.light
    expect(
      lumenSelectionCardColors(colors, true, LumenSelectionCardVariant.Outline, false, false, false)
    ).toMatchObject({ background: colors.brandSoft, border: colors.brandSolid, borderWidth: 2 })
    expect(
      lumenSelectionCardColors(colors, false, LumenSelectionCardVariant.Soft, false, false, false).background
    ).toBe(colors.surfaceMuted)
    expect(lumenSelectionCardColors(colors, true, LumenSelectionCardVariant.Outline, true, false, true).border).toBe(
      colors.danger
    )
    expect(lumenSelectionCardColors(colors, true, LumenSelectionCardVariant.Outline, false, true, false)).toMatchObject(
      { background: colors.surfaceMuted, label: colors.inkMuted, opacity: 0.6 }
    )
  })

  it('uses perceivable boundaries and readable indicators in both modes', () => {
    for (const colors of [LumenColors.light, LumenColors.dark]) {
      const unselected = lumenSelectionCardColors(colors, false, LumenSelectionCardVariant.Outline, false, false, false)
      const selected = lumenSelectionCardColors(colors, true, LumenSelectionCardVariant.Outline, false, false, false)
      expect(contrastRatio(unselected.border, unselected.background)).toBeGreaterThanOrEqual(3)
      expect(contrastRatio(selected.indicatorForeground, selected.indicatorBackground)).toBeGreaterThanOrEqual(3)
    }
  })

  it('lets a choice list decide the layout before the variant does', () => {
    expect(lumenSelectionCardLayout(LumenSelectionCardVariant.Outline, false)).toBe(LumenSelectionCardLayout.Card)
    expect(lumenSelectionCardLayout(LumenSelectionCardVariant.Soft, false)).toBe(LumenSelectionCardLayout.Card)
    expect(lumenSelectionCardLayout(LumenSelectionCardVariant.Tile, false)).toBe(LumenSelectionCardLayout.Tile)
    expect(lumenSelectionCardLayout(LumenSelectionCardVariant.Chip, false)).toBe(LumenSelectionCardLayout.Chip)
    expect(lumenSelectionCardLayout(LumenSelectionCardVariant.Chip, true)).toBe(LumenSelectionCardLayout.Row)
  })

  it('draws tile icons in brand and mutes them when disabled', () => {
    const colors = LumenColors.light
    const { Tile } = LumenSelectionCardVariant

    expect(lumenSelectionCardColors(colors, false, Tile, false, false, false).icon).toBe(colors.brand)
    expect(lumenSelectionCardColors(colors, false, Tile, false, true, false).icon).toBe(colors.inkMuted)
    expect(lumenSelectionCardColors(colors, false, LumenSelectionCardVariant.Outline, false, false, false).icon).toBe(
      colors.inkSoft
    )
  })

  it('shows a chip selection with its fill and keeps errors and focus visible', () => {
    const { Chip } = LumenSelectionCardVariant

    for (const colors of [LumenColors.light, LumenColors.dark]) {
      const rest = lumenSelectionCardColors(colors, false, Chip, false, false, false)
      const selected = lumenSelectionCardColors(colors, true, Chip, false, false, false)

      expect(contrastRatio(rest.border, rest.background)).toBeGreaterThanOrEqual(3)
      expect(contrastRatio(selected.label, selected.background)).toBeGreaterThanOrEqual(4.5)
      expect(selected).toMatchObject({ background: colors.brandSolid, label: colors.onBrand, icon: colors.onBrand })
      expect(selected).toMatchObject({ indicatorBackground: transparent, indicatorBorder: transparent })
      expect(lumenSelectionCardColors(colors, true, Chip, true, false, true)).toMatchObject({
        background: colors.brandSoft,
        border: colors.danger,
        borderWidth: 2,
        label: colors.ink
      })
      expect(lumenSelectionCardColors(colors, false, Chip, false, false, true)).toMatchObject({
        border: colors.brand,
        borderWidth: 2
      })
      expect(lumenSelectionCardColors(colors, true, Chip, false, false, true).border).not.toBe(colors.brandSolid)
    }
  })

  it('removes the row edge in a choice list without losing selection, focus or errors', () => {
    const colors = LumenColors.light
    const row = (selected: boolean, invalid: boolean, disabled: boolean, focused: boolean) =>
      lumenSelectionCardColors(colors, selected, LumenSelectionCardVariant.Outline, invalid, disabled, focused, true)

    expect(row(false, false, false, false)).toMatchObject({ border: transparent, indicatorBorder: colors.inkMuted })
    expect(row(true, false, false, false)).toMatchObject({ border: transparent, background: colors.brandSoft })
    expect(row(false, false, false, true).border).toBe(colors.brandSolid)
    expect(row(false, true, false, false).border).toBe(colors.danger)
    // The dividers are drawn behind the rows, so a disabled row can't be see-through.
    expect(row(false, false, true, false)).toMatchObject({ opacity: 1, label: colors.inkMuted })
  })

  it('stretches the native control over the card from its measured position', () => {
    expect(lumenSelectionCardRegion(246, 17, 280, 120)).toEqual({ x: -246, y: -17, width: 280, height: 120 })
    expect(lumenSelectionCardRegion(Number.NaN, Number.NaN, Number.NaN, 20)).toEqual({
      x: 0,
      y: 0,
      width: 44,
      height: 44
    })
  })

  it('keeps the content still when the edge gets thicker', () => {
    expect(lumenSelectionCardInset(1) + 1).toBe(lumenSelectionCardInset(2) + 2)
  })
})
