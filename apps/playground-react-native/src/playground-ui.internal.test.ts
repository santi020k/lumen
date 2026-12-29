import { describe, expect, test as it, vi } from 'vitest'

import { getStatGroupColumns, getStatGroupRows, toFontWeight } from './playground-ui.internal'

vi.mock('react-native', () => ({
  AccessibilityInfo: { sendAccessibilityEvent: () => undefined },
  Platform: { OS: 'web' },
  useWindowDimensions: () => ({ height: 900, width: 390 })
}))

describe('toFontWeight', () => {
  it('keeps the theme weight tokens React Native accepts', () => {
    expect([400, 500, 600, 700].map(weight => toFontWeight(weight))).toEqual([400, 500, 600, 700])
  })

  it('rounds a custom weight to the nearest supported weight', () => {
    expect(toFontWeight(640)).toBe(600)

    expect(toFontWeight(660)).toBe(700)

    expect(toFontWeight(650)).toBe(600)
  })

  it('clamps weights outside the supported range', () => {
    expect(toFontWeight(0)).toBe(100)

    expect(toFontWeight(1000)).toBe(900)
  })
})

describe('stat group layout', () => {
  it('features the first tile instead of leaving a third tile alone on a phone', () => {
    expect(getStatGroupRows(['a', 'b', 'c'], 2)).toEqual([['a'], ['b', 'c']])
    expect(getStatGroupRows(['a', 'b', 'c', 'd', 'e'], 2)).toEqual([['a'], ['b', 'c'], ['d', 'e']])
  })

  it('keeps even groups and full rows unchanged', () => {
    expect(getStatGroupRows(['a', 'b', 'c', 'd'], 2)).toEqual([
      ['a', 'b'],
      ['c', 'd']
    ])
    expect(getStatGroupRows(['a', 'b', 'c'], 3)).toEqual([['a', 'b', 'c']])
    expect(getStatGroupRows(['a', 'b', 'c'], 1)).toEqual([['a'], ['b'], ['c']])
    expect(getStatGroupRows(['a'], 2)).toEqual([['a']])
    expect(getStatGroupRows([], 2)).toEqual([])
  })

  it('stacks tiles at very large text and widens to three columns on tablets', () => {
    expect(getStatGroupColumns({ fontScale: 1, wide: false })).toBe(2)
    expect(getStatGroupColumns({ fontScale: 1, wide: true })).toBe(3)
    expect(getStatGroupColumns({ fontScale: 2, wide: true })).toBe(1)
  })
})
