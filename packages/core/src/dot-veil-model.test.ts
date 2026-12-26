import { describe, expect, test as it } from 'vitest'

import { dotVeilMotion, layoutDotVeil, openDotVeil, placeDotVeilDot } from './dot-veil-model.js'

const line = { bottom: 24, left: 0, right: 300, top: 0 }

describe('dot veil', () => {
  it('covers each line of a text and leaves room between them', () => {
    const { dots } = layoutDotVeil([line, { ...line, bottom: 48, right: 120, top: 24 }])

    expect(dots.length).toBeGreaterThan(300)
    expect(dots.every(({ x }) => x >= 0 && x <= 300)).toBe(true)
    expect(dots.every(({ x, y }) => y < 24 || x <= 120)).toBe(true)
    expect(dots.some(({ y }) => y > 21 && y < 27)).toBe(false)
  })

  it('repeats itself and stays inside its limit', () => {
    const wide = { bottom: 9000, left: 0, right: 9000, top: 0 }
    const thin = Array.from({ length: 4000 }, (_, row) => ({ bottom: row + 1, left: 0, right: 900, top: row }))

    expect(layoutDotVeil([line])).toEqual(layoutDotVeil([line]))
    expect(layoutDotVeil([wide]).dots.length).toBeLessThanOrEqual(2600)
    expect(layoutDotVeil(thin).dots.length).toBeLessThanOrEqual(2600)
    expect(layoutDotVeil([]).dots).toEqual([])
  })

  it('opens from one point and pushes dots away from it', () => {
    const { dots, gap } = layoutDotVeil([line])
    const placed = { alpha: 0, radius: 0, x: 0, y: 0 }
    const visible = (age: number): number => {
      const radius = openDotVeil(age, 300)

      return dots.filter(dot => {
        placeDotVeilDot(dot, { cover: 1, gap, originX: 0, originY: 12, radius, time: 2 }, placed)

        return placed.alpha > 0.05
      }).length
    }

    expect(visible(0)).toBe(dots.length)
    expect(visible(dotVeilMotion.openSeconds * 0.3)).toBeLessThan(dots.length)
    expect(visible(dotVeilMotion.openSeconds * 0.3)).toBeGreaterThan(0)
    expect(visible(dotVeilMotion.openSeconds)).toBe(0)

    const dot = { phase: 0, scale: 1, speed: 1, x: 100, y: 12 }

    placeDotVeilDot(dot, { cover: 1, gap: 0, originX: 0, originY: 12, radius: 95, time: 0 }, placed)

    expect(placed.x).toBeGreaterThan(105)
    expect(placed.y).toBeCloseTo(12)
  })
})
