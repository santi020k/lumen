import { describe, expect, test as it } from 'vitest'

import { flightKeyframes, motionName, revealCircle } from '../../../../examples/astro-starter/src/lib/motion'

const viewport = { width: 1280, height: 800 }

const translateOf = (frame: Keyframe | undefined): { x: number; y: number } => {
  const match = /translate\((?<x>-?[\d.]+)px, (?<y>-?[\d.]+)px\)/u.exec(String(frame?.transform ?? ''))

  return { x: Number(match?.groups?.x), y: Number(match?.groups?.y) }
}

describe('Astro starter theme reveal', () => {
  it('starts at the control and reaches the farthest viewport corner', () => {
    // A header toggle near the top right corner.
    const circle = revealCircle({ left: 1200, top: 16, width: 40, height: 40 }, viewport)

    expect(circle).toEqual({ x: 1220, y: 36, radius: Math.ceil(Math.hypot(1220, 800 - 36)) })
  })

  it('covers every corner from any origin', () => {
    for (const [left, top] of [
      [0, 0],
      [640, 400],
      [1240, 760],
      [20, 760]
    ] as const) {
      const circle = revealCircle({ left, top, width: 40, height: 40 }, viewport)

      if (!circle) throw new Error('Expected a reveal circle')

      for (const [x, y] of [
        [0, 0],
        [viewport.width, 0],
        [0, viewport.height],
        [viewport.width, viewport.height]
      ] as const) {
        expect(Math.hypot(x - circle.x, y - circle.y)).toBeLessThanOrEqual(circle.radius)
      }
    }
  })

  it('keeps an off-screen origin on the viewport edge', () => {
    expect(revealCircle({ left: 1400, top: -80, width: 40, height: 40 }, viewport)).toMatchObject({ x: 1280, y: 0 })
  })

  it('falls back when the control is hidden or the viewport is empty', () => {
    expect(revealCircle({ left: 10, top: 10, width: 0, height: 0 }, viewport)).toBeUndefined()
    expect(revealCircle({ left: Number.NaN, top: 10, width: 40, height: 40 }, viewport)).toBeUndefined()
    expect(revealCircle({ left: 10, top: 10, width: 40, height: 40 }, { width: 0, height: 800 })).toBeUndefined()
  })
})

describe('Astro starter shared element names', () => {
  it('builds valid, unique view transition identifiers', () => {
    expect(motionName('starter-folio', 'form', 'art')).toBe('starter-folio-form-art')
    expect(motionName('starter-store', 'quick-view-arc', 'name')).toBe('starter-store-quick-view-arc-name')
    expect(motionName('starter-folio', 'a b/c."d"', 'title')).toBe('starter-folio-a-b-c--d--title')
    expect(motionName('starter-folio', 'form', 'art')).not.toBe(motionName('starter-folio', 'form', 'title'))
  })

  it('handles long adversarial keys in linear time', () => {
    const key = `${'a.'.repeat(50_000)}!`
    const started = performance.now()

    expect(motionName('starter', key, 'art')).toHaveLength('starter-'.length + key.length + '-art'.length)
    expect(performance.now() - started).toBeLessThan(250)
  })
})

describe('Astro starter add-to-bag flight', () => {
  const product = { left: 100, top: 500, width: 200, height: 200 }
  const bag = { left: 1100, top: 20, width: 40, height: 24 }

  it('lands on the target center and shrinks along the way', () => {
    const frames = flightKeyframes(product, bag)

    expect(frames.at(0)).toMatchObject({ offset: 0, opacity: 1, transform: 'translate(0.0px, 0.0px) scale(1.000)' })
    expect(frames.at(-1)?.offset).toBe(1)
    expect(translateOf(frames.at(-1))).toEqual({ x: 920, y: -568 })
    expect(Number(/scale\((?<scale>[\d.]+)\)/u.exec(String(frames.at(-1)?.transform))?.groups?.scale)).toBeLessThan(1)
  })

  it('arcs above the higher end instead of cutting straight across', () => {
    // A flight between two points at the same height must still rise.
    const frames = flightKeyframes(product, { ...product, left: 900 })
    const peak = Math.min(...frames.map(frame => translateOf(frame).y))

    expect(peak).toBeLessThan(-20)
    expect(translateOf(frames.at(-1))).toEqual({ x: 800, y: 0 })
  })

  it('keeps offsets ordered so the animation is valid', () => {
    const offsets = flightKeyframes(product, bag).map(frame => frame.offset ?? -1)

    expect(offsets).toEqual([...offsets].sort((first, second) => first - second))
    expect(new Set(offsets).size).toBe(offsets.length)
  })

  it('skips a flight with a hidden end', () => {
    expect(flightKeyframes(product, { ...bag, width: 0 })).toEqual([])
    expect(flightKeyframes({ ...product, height: Number.POSITIVE_INFINITY }, bag)).toEqual([])
  })
})
