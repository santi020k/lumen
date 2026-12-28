import { describe, expect, test as it } from 'vitest'

import {
  lumenExpandableAccessibilityLevel,
  lumenExpandableChevronRotation,
  lumenExpandableMotion,
  lumenExpandablePlusState
} from '../src/main/ets/components/ExpandableMotion'
import { LumenMotion } from '../src/main/ets/tokens/Tokens.generated'

describe('expandable motion', () => {
  it('uses the standard Lumen duration and easing when motion is allowed', () => {
    expect(lumenExpandableMotion(false)).toEqual({
      duration: LumenMotion.standardDurationMillis,
      easing: LumenMotion.standardEasing
    })
  })

  it('skips body and indicator motion when reduced motion is enabled', () => {
    expect(lumenExpandableMotion(true).duration).toBe(0)
  })

  it('turns indicators without swapping glyphs', () => {
    expect(lumenExpandableChevronRotation(false)).toBe(0)
    expect(lumenExpandableChevronRotation(true)).toBe(180)
    expect(lumenExpandablePlusState(false)).toEqual({ rotation: 90, opacity: 1 })
    expect(lumenExpandablePlusState(true)).toEqual({ rotation: 0, opacity: 0 })
  })

  it('hides collapsing bodies from accessibility', () => {
    expect(lumenExpandableAccessibilityLevel(true)).toBe('auto')
    expect(lumenExpandableAccessibilityLevel(false)).toBe('no-hide-descendants')
  })
})
