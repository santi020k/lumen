// @vitest-environment jsdom
import { afterEach, describe, expect, test, vi } from 'vitest'

import {
  bindLumenMarqueeVelocity,
  easeLumenMarqueeRate,
  lumenMarqueeVelocityMaxBoost,
  normalizeLumenMarqueeVelocity,
  resolveLumenMarqueeBoost
} from './marquee.js'

describe('velocity helpers', () => {
  test('accepts boost and follow and turns anything else off', () => {
    expect(normalizeLumenMarqueeVelocity('boost')).toBe('boost')
    expect(normalizeLumenMarqueeVelocity('follow')).toBe('follow')
    expect(normalizeLumenMarqueeVelocity('fast')).toBe('none')
    expect(normalizeLumenMarqueeVelocity(undefined)).toBe('none')
  })

  test('adds one loop speed per 220 px/s of scroll in either direction, capped', () => {
    expect(resolveLumenMarqueeBoost(0)).toBe(1)
    expect(resolveLumenMarqueeBoost(220)).toBe(2)
    expect(resolveLumenMarqueeBoost(-440)).toBe(3)
    expect(resolveLumenMarqueeBoost(1_000_000)).toBe(1 + lumenMarqueeVelocityMaxBoost)
    expect(resolveLumenMarqueeBoost(Number.NaN)).toBe(1)
    expect(resolveLumenMarqueeBoost(Number.POSITIVE_INFINITY)).toBe(1)
  })

  test('speeds up faster than it settles back', () => {
    const rising = easeLumenMarqueeRate(1, 7, 100) - 1
    const falling = 7 - easeLumenMarqueeRate(7, 1, 100)

    expect(rising).toBeGreaterThan(falling)
    expect(easeLumenMarqueeRate(3, 3, 100)).toBe(3)
    expect(easeLumenMarqueeRate(1, 7, -50)).toBe(1)
  })
})

interface FakeAnimation {
  animationName: string
  currentTime: number
  effect: { getComputedTiming: () => { duration: number } }
  playbackRate: number
}

const frames = new Map<number, FrameRequestCallback>()
const cleanups: (() => void)[] = []
let clock = 0
let nextFrame = 0

/** Removes and returns the oldest queued frame callback. */
const takeFrame = (): FrameRequestCallback | undefined => {
  const [entry] = frames

  if (!entry) return undefined

  frames.delete(entry[0])

  return entry[1]
}

const bind = (root: HTMLElement, mode: Parameters<typeof bindLumenMarqueeVelocity>[1]): (() => void) => {
  const cleanup = bindLumenMarqueeVelocity(root, mode)

  cleanups.push(cleanup)

  return cleanup
}

const setScroll = (y: number, at: number): void => {
  clock = at

  Object.defineProperty(window, 'scrollY', { configurable: true, value: y })

  window.dispatchEvent(new Event('scroll'))
}

/** Runs queued frames `step` ms apart until none are requested, up to a limit. */
const flushFrames = (step = 50, limit = 200): void => {
  for (let index = 0; index < limit && frames.size > 0; index += 1) {
    clock += step

    takeFrame()?.(clock)
  }
}

const loop = (animationName = 'ui-marquee-scroll'): FakeAnimation => ({
  animationName,
  currentTime: 500,
  effect: { getComputedTiming: () => ({ duration: 40_000 }) },
  playbackRate: 1
})

/** A band whose track reports `animations` for a subtree query, as browsers do for vertical sets. */
const mountBand = (animations: FakeAnimation[] = [loop()]): { animation: FakeAnimation, root: HTMLElement } => {
  const root = document.createElement('div')
  const track = document.createElement('div')

  root.className = 'ui-marquee'

  track.className = 'ui-marquee__track'

  Object.defineProperty(track, 'getAnimations', {
    configurable: true,
    value: (options?: { subtree?: boolean }) => options?.subtree === true ? animations : []
  })

  root.append(track)

  document.body.append(root)

  const [animation = loop()] = animations

  return { animation, root }
}

const stubFrames = (): void => {
  clock = 0

  frames.clear()

  vi.spyOn(window.performance, 'now').mockImplementation(() => clock)

  vi.spyOn(window, 'requestAnimationFrame').mockImplementation(callback => {
    nextFrame += 1

    frames.set(nextFrame, callback)

    return nextFrame
  })

  vi.spyOn(window, 'cancelAnimationFrame').mockImplementation(id => {
    frames.delete(id)
  })
}

afterEach(() => {
  for (const cleanup of cleanups.splice(0)) cleanup()

  vi.restoreAllMocks()
  document.body.replaceChildren()
  Object.defineProperty(window, 'scrollY', { configurable: true, value: 0 })
})

describe('bindLumenMarqueeVelocity', () => {
  test('boost speeds the loop up with scroll speed and settles back to normal', () => {
    stubFrames()

    const { animation, root } = mountBand()

    bind(root, 'boost')

    setScroll(220, 100)

    takeFrame()?.(116)

    expect(animation.playbackRate).toBeGreaterThan(1)

    flushFrames()

    expect(animation.playbackRate).toBe(1)
    expect(frames.size).toBe(0)
  })

  test('boost keeps the loop direction when the page scrolls up', () => {
    stubFrames()

    const { animation, root } = mountBand()

    Object.defineProperty(window, 'scrollY', { configurable: true, value: 600 })

    bind(root, 'boost')

    setScroll(300, 100)

    takeFrame()?.(116)

    expect(animation.playbackRate).toBeGreaterThan(1)
  })

  test('follow reverses while scrolling up and keeps whole-loop headroom so reversal never stops', () => {
    stubFrames()

    const { animation, root } = mountBand()

    Object.defineProperty(window, 'scrollY', { configurable: true, value: 600 })

    bind(root, 'follow')

    setScroll(300, 100)

    flushFrames()

    expect(animation.playbackRate).toBe(-1)
    expect(animation.currentTime).toBeGreaterThan(40_000 * 1000)

    setScroll(500, clock + 100)

    flushFrames()

    expect(animation.playbackRate).toBe(1)
  })

  test('speeds up only the marquee loops in the track subtree, as vertical bands animate their sets', () => {
    stubFrames()

    const vertical = loop('ui-marquee-scroll-y')
    const unrelated = loop('ui-skeleton-pulse')
    const { root } = mountBand([vertical, unrelated])

    bind(root, 'boost')

    setScroll(440, 100)

    takeFrame()?.(116)

    expect(vertical.playbackRate).toBeGreaterThan(1)
    expect(unrelated.playbackRate).toBe(1)
  })

  test('cleanup stops listening and restores normal speed', () => {
    stubFrames()

    const { animation, root } = mountBand()
    const cleanup = bind(root, 'boost')

    setScroll(400, 100)

    takeFrame()?.(116)

    expect(animation.playbackRate).toBeGreaterThan(1)

    cleanup()

    expect(animation.playbackRate).toBe(1)
    expect(frames.size).toBe(0)

    setScroll(900, 200)

    expect(frames.size).toBe(0)
  })

  test('does nothing under a local reduced-motion preference', () => {
    stubFrames()

    const { animation, root } = mountBand()

    document.body.dataset.uiMotion = 'reduce'

    bind(root, 'boost')

    setScroll(400, 100)

    expect(frames.size).toBe(0)
    expect(animation.playbackRate).toBe(1)

    delete document.body.dataset.uiMotion
  })

  test('none and a missing track are harmless', () => {
    stubFrames()

    const root = document.createElement('div')

    document.body.append(root)

    bindLumenMarqueeVelocity(root, 'none')()

    bind(root, 'boost')

    setScroll(400, 100)

    expect(() => {
      flushFrames()
    }).not.toThrow()
  })
})
