import { describe, expect, test as it } from 'vitest'

import {
  createLumenSwipeCardVelocityTracker,
  getLumenSwipeCardCommitDistance,
  getLumenSwipeCardCueOpacity,
  getLumenSwipeCardPhysicalSign,
  getLumenSwipeCardProgress,
  getLumenSwipeCardRotation,
  isLumenSwipeCardDirection,
  isLumenSwipeCardTone,
  lumenSwipeCardMinDistance,
  resolveLumenSwipeCardAxis,
  resolveLumenSwipeCardDirection,
  resolveLumenSwipeCardKeyDirection,
  resolveLumenSwipeCardRelease,
  resolveLumenSwipeCardTone
} from './swipe-card.js'

describe('swipe card direction mapping', () => {
  it('maps physical movement to logical start and end, flipped in RTL', () => {
    expect(resolveLumenSwipeCardDirection(-10)).toBe('start')
    expect(resolveLumenSwipeCardDirection(10)).toBe('end')
    expect(resolveLumenSwipeCardDirection(-10, true)).toBe('end')
    expect(resolveLumenSwipeCardDirection(10, true)).toBe('start')
    expect(resolveLumenSwipeCardDirection(0)).toBeUndefined()
    expect(resolveLumenSwipeCardDirection(Number.NaN)).toBeUndefined()
  })

  it('returns the physical exit sign for a logical direction', () => {
    expect(getLumenSwipeCardPhysicalSign('start')).toBe(-1)
    expect(getLumenSwipeCardPhysicalSign('end')).toBe(1)
    expect(getLumenSwipeCardPhysicalSign('start', true)).toBe(1)
    expect(getLumenSwipeCardPhysicalSign('end', true)).toBe(-1)
  })

  it('maps arrow keys to the action on that side of the card', () => {
    expect(resolveLumenSwipeCardKeyDirection('ArrowLeft')).toBe('start')
    expect(resolveLumenSwipeCardKeyDirection('ArrowRight')).toBe('end')
    expect(resolveLumenSwipeCardKeyDirection('ArrowLeft', true)).toBe('end')
    expect(resolveLumenSwipeCardKeyDirection('ArrowRight', true)).toBe('start')
    expect(resolveLumenSwipeCardKeyDirection('ArrowUp')).toBeUndefined()
    expect(resolveLumenSwipeCardKeyDirection('Enter')).toBeUndefined()
  })

  it('validates directions and tones and applies tone defaults', () => {
    expect(isLumenSwipeCardDirection('start')).toBe(true)
    expect(isLumenSwipeCardDirection('up')).toBe(false)
    expect(isLumenSwipeCardDirection(undefined)).toBe(false)
    expect(isLumenSwipeCardTone('danger')).toBe(true)
    expect(isLumenSwipeCardTone('purple')).toBe(false)
    expect(resolveLumenSwipeCardTone('start', undefined)).toBe('neutral')
    expect(resolveLumenSwipeCardTone('end', null)).toBe('brand')
    expect(resolveLumenSwipeCardTone('end', 'bogus')).toBe('brand')
    expect(resolveLumenSwipeCardTone('start', 'danger')).toBe('danger')
  })
})

describe('swipe card axis lock', () => {
  it('waits for the slop, then locks to the dominant axis', () => {
    expect(resolveLumenSwipeCardAxis(3, 2)).toBeUndefined()
    expect(resolveLumenSwipeCardAxis(12, 3)).toBe('horizontal')
    expect(resolveLumenSwipeCardAxis(-12, 3)).toBe('horizontal')
    expect(resolveLumenSwipeCardAxis(4, 12)).toBe('vertical')
  })

  it('resolves ties to vertical so page scrolling wins', () => {
    expect(resolveLumenSwipeCardAxis(10, 10)).toBe('vertical')
    expect(resolveLumenSwipeCardAxis(10, -10)).toBe('vertical')
  })
})

describe('swipe card release decision', () => {
  it('commits past 35% of the width and springs back below it', () => {
    expect(getLumenSwipeCardCommitDistance(400)).toBe(140)
    expect(resolveLumenSwipeCardRelease({ deltaX: 140, width: 400 })).toBe('end')
    expect(resolveLumenSwipeCardRelease({ deltaX: -150, width: 400 })).toBe('start')
    expect(resolveLumenSwipeCardRelease({ deltaX: 139, width: 400 })).toBeUndefined()
    expect(resolveLumenSwipeCardRelease({ deltaX: 0, velocityX: 3, width: 400 })).toBeUndefined()
  })

  it('keeps a minimum distance for narrow or unmeasured cards', () => {
    expect(getLumenSwipeCardCommitDistance(0)).toBe(lumenSwipeCardMinDistance)
    expect(getLumenSwipeCardCommitDistance(-50)).toBe(lumenSwipeCardMinDistance)
    expect(getLumenSwipeCardCommitDistance(Number.NaN)).toBe(lumenSwipeCardMinDistance)
    expect(resolveLumenSwipeCardRelease({ deltaX: 47, width: 0 })).toBeUndefined()
    expect(resolveLumenSwipeCardRelease({ deltaX: 48, width: 0 })).toBe('end')
  })

  it('commits a flick that moves the same way as the drag', () => {
    expect(resolveLumenSwipeCardRelease({ deltaX: 40, velocityX: 0.8, width: 400 })).toBe('end')
    expect(resolveLumenSwipeCardRelease({ deltaX: -40, velocityX: -0.5, width: 400 })).toBe('start')
  })

  it('ignores flicks that are too slow, too short, or reversing', () => {
    expect(resolveLumenSwipeCardRelease({ deltaX: 40, velocityX: 0.3, width: 400 })).toBeUndefined()
    expect(resolveLumenSwipeCardRelease({ deltaX: 10, velocityX: 2, width: 400 })).toBeUndefined()
    expect(resolveLumenSwipeCardRelease({ deltaX: 60, velocityX: -2, width: 400 })).toBeUndefined()
    expect(
      resolveLumenSwipeCardRelease({ deltaX: 60, velocityX: Number.POSITIVE_INFINITY, width: 400 })
    ).toBeUndefined()
  })

  it('maps the committed direction through RTL', () => {
    expect(resolveLumenSwipeCardRelease({ deltaX: 200, rtl: true, width: 400 })).toBe('start')
    expect(resolveLumenSwipeCardRelease({ deltaX: -40, rtl: true, velocityX: -1, width: 400 })).toBe('end')
  })
})

describe('swipe card progress and cues', () => {
  it('clamps signed progress to the commit distance', () => {
    expect(getLumenSwipeCardProgress(70, 400)).toBe(0.5)
    expect(getLumenSwipeCardProgress(-70, 400)).toBe(-0.5)
    expect(getLumenSwipeCardProgress(900, 400)).toBe(1)
    expect(getLumenSwipeCardProgress(-900, 400)).toBe(-1)
    expect(getLumenSwipeCardRotation(140, 400)).toBe(8)
    expect(getLumenSwipeCardRotation(-70, 400, 10)).toBe(-5)
  })

  it('fades in only the cue on the side the card moves toward', () => {
    expect(getLumenSwipeCardCueOpacity(0, 400)).toEqual({ end: 0, start: 0 })
    expect(getLumenSwipeCardCueOpacity(70, 400)).toEqual({ end: 0.5, start: 0 })
    expect(getLumenSwipeCardCueOpacity(-280, 400)).toEqual({ end: 0, start: 1 })
    expect(getLumenSwipeCardCueOpacity(70, 400, true)).toEqual({ end: 0, start: 0.5 })
  })
})

describe('swipe card velocity tracker', () => {
  it('estimates velocity from recent samples and resets', () => {
    const tracker = createLumenSwipeCardVelocityTracker(100)

    expect(tracker.velocity()).toBe(0)

    tracker.add(0, 0)
    tracker.add(50, 50)
    tracker.add(100, 100)

    expect(tracker.velocity()).toBe(1)

    tracker.add(110, 300)
    tracker.add(120, 310)

    // Only samples inside the window, plus one baseline just before it, count.
    expect(tracker.velocity()).toBeCloseTo(20 / 210)

    tracker.reset()

    expect(tracker.velocity()).toBe(0)
  })

  it('ignores non-finite samples and identical timestamps', () => {
    const tracker = createLumenSwipeCardVelocityTracker()

    tracker.add(Number.NaN, 0)
    tracker.add(10, Number.POSITIVE_INFINITY)
    tracker.add(10, 5)
    tracker.add(40, 5)

    expect(tracker.velocity()).toBe(0)
  })

  it('stays bounded for long drags', () => {
    const tracker = createLumenSwipeCardVelocityTracker(100)

    for (let time = 0; time < 100_000; time += 4) tracker.add(time / 2, time)

    expect(tracker.velocity()).toBeCloseTo(0.5)
  })
})
