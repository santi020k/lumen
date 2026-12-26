import { describe, expect, test as it } from 'vitest'

import {
  createDotRandom,
  createDotStatusLattice,
  createDotSurfacePlacement,
  dotFieldAlpha,
  dotFieldMotion,
  dotShapeMotion,
  dotStatusMotion,
  followDot,
  gatherDotShape,
  layoutDotSurface,
  liftDotField,
  moveDotShapeDot,
  placeDotSurfaceDot,
  pulseDotStatus,
  pushDotShape,
  shakeDotSurface,
  stillDotStatus
} from './dot-model.js'

describe('dot motion', () => {
  it('repeats a random sequence for the same seed', () => {
    const first = createDotRandom(7)
    const second = createDotRandom(7)
    const values = Array.from({ length: 50 }, () => first())

    expect(values).toEqual(Array.from({ length: 50 }, () => second()))
    expect(values.every(value => value >= 0 && value < 1)).toBe(true)
  })

  it('follows a target and lands on it at once when still', () => {
    expect(followDot(1, 0, { elapsed: 0.1, still: false }, 2)).toBeCloseTo(Math.exp(-0.2))
    expect(followDot(1, 0, { elapsed: 0, still: true }, 2)).toBe(0)
  })

  it('raises the field where a ripple passes and lets it fade', () => {
    const quiet = liftDotField(100, 100, 0, [])
    const age = 0.2
    const passing = liftDotField(100, 100, 0, [{ age, x: 100 - age * dotFieldMotion.rippleSpeed, y: 100 }])
    const finished = liftDotField(100, 100, 0, [{ age: dotFieldMotion.rippleSeconds, x: 100, y: 100 }])

    expect(passing).toBeGreaterThan(quiet + 0.7)
    expect(finished).toBeCloseTo(quiet)
    expect(dotFieldAlpha(passing)).toBe(0.9)
  })

  it('settles every surface dot on its lattice point', () => {
    const { dots, gap } = layoutDotSurface(200, 120, 12)
    const placed = createDotSurfacePlacement()

    for (const dot of dots) {
      placeDotSurfaceDot(dot, { gap, height: 120, scatter: 0, time: 3, width: 200 }, placed)

      expect(placed).toMatchObject({ flatness: 1, loose: 0, x: dot.x, y: dot.y })
      expect(placed.radius).toBeCloseTo(gap * 0.4)
    }
  })

  it('shakes a surface only while it turns into an error', () => {
    expect(shakeDotSurface(0, 0.2)).toBeCloseTo(0)
    expect(shakeDotSurface(1, 0.2)).toBeCloseTo(0)
    expect(Math.abs(shakeDotSurface(0.5, 0.2))).toBeGreaterThan(1)
  })

  it('sends the dots of one shape to the next', () => {
    const size = { height: 40, width: 100 }
    const previous = [
      { opacity: 1, x: 5, y: 5 },
      { opacity: 1, x: 90, y: 30 }
    ]
    const points = [
      { x: 80, y: 20 },
      { x: 20, y: 20 }
    ]
    const dots = gatherDotShape(points, previous, size, createDotRandom(11))

    expect(dots.map(dot => [dot.fromX, dot.homeX])).toEqual([
      [5, 20],
      [90, 80]
    ])

    for (const dot of dots) {
      moveDotShapeDot(dot, dotShapeMotion.flightSeconds + dotShapeMotion.longestDelay)

      expect(dot.x).toBeCloseTo(dot.homeX)
      expect(dot.y).toBeCloseTo(dot.homeY)
    }
  })

  it('keeps the start of a flight when a shape is gathered again before it moves', () => {
    const size = { height: 40, width: 100 }
    const points = [
      { x: 20, y: 20 },
      { x: 80, y: 20 }
    ]
    const first = gatherDotShape(points, [], size, createDotRandom(11))
    const second = gatherDotShape(points, first, size, createDotRandom(12))

    expect(second.map(dot => [dot.fromX, dot.fromY])).toEqual(first.map(dot => [dot.fromX, dot.fromY]))
    expect(first.every(dot => dot.x === dot.fromX && dot.x !== dot.homeX)).toBe(true)
  })

  it('fades in new dots and never fades one back', () => {
    const size = { height: 40, width: 100 }
    const points = [{ x: 20, y: 20 }]
    const [first] = gatherDotShape(points, [], size, createDotRandom(11))

    if (!first) throw new Error('A point needs a dot.')

    expect(first.opacity).toBe(0)

    moveDotShapeDot(first, first.delay + dotShapeMotion.appearSeconds / 2)

    expect(first.opacity).toBeCloseTo(0.5)

    const [again] = gatherDotShape(points, [first], size, createDotRandom(12))

    if (!again) throw new Error('A point needs a dot.')

    moveDotShapeDot(again, 0)

    expect(again.opacity).toBeCloseTo(0.5)

    moveDotShapeDot(again, Number.POSITIVE_INFINITY)

    expect(again.opacity).toBe(1)
  })

  it('pushes shape dots only near the pointer', () => {
    expect(pushDotShape(0)).toBe(dotShapeMotion.pushDistance)
    expect(pushDotShape(dotShapeMotion.pushReach)).toBe(0)
  })
})

describe('dot status timing', () => {
  const { markDiameter, pulseSeconds, restDiameter } = dotStatusMotion

  it('peaks at 22% of the loop, rests after 60% and repeats', () => {
    expect(pulseDotStatus(0, 9, 0)).toBeCloseTo(restDiameter)
    expect(pulseDotStatus(0, 9, pulseSeconds * 0.22)).toBeCloseTo(markDiameter)
    expect(pulseDotStatus(0, 9, pulseSeconds * 0.8)).toBe(restDiameter)
    expect(pulseDotStatus(4, 9, 1)).toBeCloseTo(pulseDotStatus(4, 9, 1 + pulseSeconds))
  })

  it('lights later steps later', () => {
    const peak = pulseSeconds * 0.22

    expect(pulseDotStatus(3, 12, peak + (3 / 12) * pulseSeconds)).toBeCloseTo(markDiameter)
  })

  it('keeps resting dots still and grades the others without motion', () => {
    expect(pulseDotStatus(-1, 16, 0.4)).toBe(restDiameter)
    expect(stillDotStatus(-1, 16)).toBeCloseTo(0.18)
    expect(stillDotStatus(15, 16)).toBeGreaterThan(stillDotStatus(3, 16))
  })

  it.each(['orbit', 'ripple', 'scan'] as const)('keeps every %s step inside the loop', pattern => {
    for (const isSmall of [true, false]) {
      const { dots, grid, steps } = createDotStatusLattice(pattern, isSmall)

      expect(dots).toHaveLength(grid * grid)
      expect(dots.every(dot => dot.step >= -1 && dot.step < steps)).toBe(true)
      expect(dots.some(dot => dot.success)).toBe(true)
      expect(dots.some(dot => dot.error)).toBe(true)
    }
  })
})
