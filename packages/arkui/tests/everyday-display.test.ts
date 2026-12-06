import { describe, expect, test as it } from 'vitest'
import {
  LumenStatusDotTone,
  lumenDescriptionColumns,
  lumenDescriptionRows,
  lumenStatusDotColor,
  lumenStatusDotShouldPulse,
  lumenTagItems,
  lumenTagRemovable,
  lumenTagRemovalFocus,
  lumenToggleGroupChange,
  lumenToggleGroupItems,
  lumenToggleGroupSelection
} from '../src/main/ets/components/EverydayDisplay'
import { lumenThemeValues } from '../src/main/ets/theme/ThemeValues'

describe('ArkUI everyday display controls', () => {
  it('keeps independent toggle values controlled and ordered while guarding disabled items', () => {
    const items = [
      { value: 'bold', label: 'Bold' },
      { value: 'italic', label: 'Italic' },
      { value: 'locked', label: 'Locked', disabled: true }
    ]
    expect(lumenToggleGroupChange(items, ['bold'], 'italic', true, false)).toEqual(['bold', 'italic'])
    expect(lumenToggleGroupChange(items, ['bold', 'italic'], 'bold', false, false)).toEqual(['italic'])
    expect(lumenToggleGroupChange(items, [], 'locked', true, false)).toEqual([])
    expect(lumenToggleGroupChange(items, ['locked'], 'locked', false, false)).toEqual(['locked'])
    expect(lumenToggleGroupChange(items, [], 'bold', true, true)).toEqual([])
    expect(lumenToggleGroupChange(items, [], 'missing', true, false)).toEqual([])
    expect(lumenToggleGroupSelection(items, ['italic', 'missing', 'italic', 'bold'])).toEqual(['bold', 'italic'])
  })
  it('does not render ambiguous or unnamed collection actions', () => {
    const items = [
      { value: '', label: 'Empty' },
      { value: 'blank', label: ' ' },
      { value: 'a', label: 'First' },
      { value: 'a', label: 'Duplicate' }
    ]
    expect(lumenToggleGroupItems(items)).toEqual([{ value: 'a', label: 'First' }])
    expect(lumenTagItems(items)).toEqual([{ value: 'a', label: 'First' }])
    expect(lumenTagRemovable({ value: 'a', label: 'A' }, false)).toBe(false)
    expect(lumenTagRemovable({ value: 'a', label: 'A' }, true)).toBe(true)
    expect(lumenTagRemovable({ value: 'a', label: 'A', removable: false }, true)).toBe(false)
  })
  it('restores surviving tag identities from the order before removal', () => {
    const previous = ['a', 'b', 'c', 'd']
    const tags = (values: string[]) => values.map(value => ({ value, label: value.toUpperCase() }))
    expect(lumenTagRemovalFocus(tags(['c', 'd']), previous, 'b')).toBe('c')
    expect(lumenTagRemovalFocus(tags(['new', 'd', 'c']), previous, 'b')).toBe('c')
    expect(lumenTagRemovalFocus(tags(['a', 'b']), previous, 'c')).toBe('b')
    expect(lumenTagRemovalFocus(tags(['a']), previous, 'c')).toBe('a')
    expect(lumenTagRemovalFocus(tags(['new']), ['old'], 'old')).toBe('')
    expect(lumenTagRemovalFocus([], previous, 'b')).toBe('')
  })
  it('waits for actual removal and ignores unrelated updates or a restored removed tag', () => {
    const tags = [
      { value: 'a', label: 'A' },
      { value: 'b', label: 'B', disabled: true, removable: false }
    ]
    expect(lumenTagRemovalFocus(tags, ['a', 'b', 'c'], 'b')).toBeUndefined()
    expect(lumenTagRemovalFocus([{ value: 'b', label: '' }], ['a', 'b'], 'b')).toBeUndefined()
    expect(lumenTagRemovalFocus(tags, ['a'], 'missing')).toBeUndefined()
    expect(lumenTagRemovalFocus(tags, [], 'a')).toBeUndefined()
  })
  it('rechecks eligibility and never substitutes new tags for unavailable prior neighbors', () => {
    const tags = [
      { value: 'new', label: 'New' },
      { value: 'd', label: 'D', disabled: true },
      { value: 'c', label: 'C', removable: false },
      { value: 'a', label: 'A' }
    ]
    expect(lumenTagRemovalFocus(tags, ['a', 'b', 'c', 'd'], 'b')).toBe('a')
    expect(lumenTagRemovalFocus(tags.slice(0, 3), ['a', 'b', 'c', 'd'], 'b')).toBe('')
    expect(lumenTagRemovalFocus(tags, ['b'], 'b')).toBe('')
  })
  it('keeps descriptions in row-major order with finite meaningful column bounds', () => {
    const items = [
      { label: 'Owner', value: 'Lumen' },
      { label: 'Status', value: 'Ready' },
      { label: 'Owner', value: 'Team' }
    ]
    const rows = lumenDescriptionRows(items, 2)
    expect(rows.map(row => row.cells.map(cell => cell.value))).toEqual([['Lumen', 'Ready'], ['Team']])
    expect(new Set(rows.flatMap(row => row.cells.map(cell => cell.key))).size).toBe(3)
    expect(lumenDescriptionColumns(Number.NaN, 3)).toBe(1)
    expect(lumenDescriptionColumns(-3, 3)).toBe(1)
    expect(lumenDescriptionColumns(1.9, 3)).toBe(1)
    expect(lumenDescriptionColumns(100, 3)).toBe(3)
    expect(lumenDescriptionRows([], 2)).toEqual([])
  })
  it('uses explicit current color or documented theme fallback and gates motion', () => {
    const colors = lumenThemeValues(false).colors
    expect(lumenStatusDotColor(colors, LumenStatusDotTone.Current, '')).toBe(colors.ink)
    expect(lumenStatusDotColor(colors, LumenStatusDotTone.Current, '#123456')).toBe('#123456')
    expect(lumenStatusDotColor(colors, LumenStatusDotTone.Neutral, '')).toBe(colors.inkMuted)
    expect(lumenStatusDotColor(colors, LumenStatusDotTone.Brand, '')).toBe(colors.brand)
    expect(lumenStatusDotColor(colors, LumenStatusDotTone.Success, '')).toBe(colors.success)
    expect(lumenStatusDotColor(colors, LumenStatusDotTone.Warning, '')).toBe(colors.warning)
    expect(lumenStatusDotColor(colors, LumenStatusDotTone.Danger, '')).toBe(colors.danger)
    expect(lumenStatusDotShouldPulse(true, false, true)).toBe(true)
    expect(lumenStatusDotShouldPulse(true, true, true)).toBe(false)
    expect(lumenStatusDotShouldPulse(false, false, true)).toBe(false)
    expect(lumenStatusDotShouldPulse(true, false, false)).toBe(false)
  })
})
