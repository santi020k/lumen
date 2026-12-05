import { describe, expect, test as it, vi } from 'vitest'

import { toFontWeight } from './playground-ui.internal'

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
