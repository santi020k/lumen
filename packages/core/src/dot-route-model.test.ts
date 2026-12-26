import { describe, expect, test as it } from 'vitest'

import { countDotRoute, dotRouteMotion, followDotPath, measureDotPath, placeDotRouteDot } from './dot-route-model.js'

describe('dot routes', () => {
  const path = measureDotPath([
    { x: 0, y: 0 },
    { x: 30, y: 0 },
    { x: 30, y: 40 }
  ])

  it('walks a path in even steps and stays on it', () => {
    expect(path).toHaveLength(70)
    expect(followDotPath(path, 15)).toEqual({ x: 15, y: 0 })
    expect(followDotPath(path, 50)).toEqual({ x: 30, y: 20 })
    expect(followDotPath(path, -5)).toEqual({ x: 0, y: 0 })
    expect(followDotPath(path, 500)).toEqual({ x: 30, y: 40 })
    // To the left of a line that goes right is up.
    expect(followDotPath(path, 15, 2)).toEqual({ x: 15, y: -2 })
  })

  it('copes with a path that has no length', () => {
    expect(followDotPath(measureDotPath([]), 3)).toEqual({ x: 0, y: 0 })
    expect(followDotPath(measureDotPath([{ x: 4, y: 5 }]), 3)).toEqual({ x: 4, y: 5 })
  })

  const { gap, speed } = dotRouteMotion
  const placeAll = (moment: { drawn?: number; settled: number; time: number }) =>
    Array.from({ length: countDotRoute(200, gap) }, (_, index) => {
      const placed = { along: 0, alpha: 0, radius: 0, side: 0 }

      placeDotRouteDot(index, { drawn: 1, gap, length: 200, ...moment }, placed)

      return placed
    }).filter(({ alpha }) => alpha > 0)

  it('moves loose dots toward the end without a jump', () => {
    const near = (time: number): { along: number; side: number } => {
      const [closest] = placeAll({ settled: 0, time }).sort(
        (first, second) => Math.abs(first.along - 100) - Math.abs(second.along - 100)
      )

      if (!closest) throw new Error('The route has no dots.')

      return closest
    }
    const wrap = (gap * 20) / speed
    // Dots enter and leave at the ends, so only the ones between them have a counterpart.
    const before = placeAll({ settled: 0, time: wrap - 0.001 }).filter(({ along }) => along > 5 && along < 195)
    const after = placeAll({ settled: 0, time: wrap + 0.001 })

    // The row starts over here, but each dot continues from where it was.
    expect(before.length).toBeGreaterThan(10)

    for (const { along, side } of before) {
      const next = after.find(dot => Math.abs(dot.along - along) < 0.1)

      expect(next?.side).toBeCloseTo(side, 1)
    }

    expect(near(1).along).not.toBeCloseTo(near(1.2).along, 1)
  })

  it('fills the line once a route is done', () => {
    const planned = placeAll({ settled: 0, time: 2 })
    const done = placeAll({ settled: 1, time: 2 })

    expect(done.length).toBeGreaterThan(planned.length * 2.5)
    expect(done.every(({ alpha, side }) => alpha === 1 && Math.abs(side) === 0)).toBe(true)
    expect(done[0]?.along).toBe(0)
  })

  it('draws a new route from its start', () => {
    const half = placeAll({ drawn: 0.5, settled: 1, time: 2 })

    expect(Math.max(...half.map(({ along }) => along))).toBeLessThanOrEqual(100)
    expect(placeAll({ drawn: 0, settled: 0, time: 2 })).toEqual([])
  })
})
