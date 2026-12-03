import { describe, expect, test as it } from 'vitest'

import type { LumenFormOption } from '../src/main/ets/components/FormControls'
import {
  LumenSelectionCardVariant,
  lumenCheckboxGroupProposal,
  lumenSelectionCardColors,
  lumenSelectionCardDimension,
  lumenSelectionCardShouldNotify
} from '../src/main/ets/components/SelectionCards'
import { LumenColors } from '../src/main/ets/tokens/Tokens.generated'
import { contrastRatio } from './color-contrast'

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
})
