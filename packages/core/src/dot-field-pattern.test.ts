import { describe, expect, test as it } from 'vitest'

import { dotDetailWeight } from './dot-clock.js'
import { layoutDotPattern } from './dot-field-pattern.js'
import { normalizeLumenDotFieldPattern } from './dot-options.js'

describe('sculpted dot fields', () => {
  it.each(['knot', 'orbit', 'wave'] as const)('%s caps work and stays clear of content', pattern => {
    const quiet = [{ bottom: 20_000, left: 0, right: 10_000, top: 0 }]
    const field = layoutDotPattern(pattern, 20_000, 20_000, 'high', quiet)

    field.project(0, 6, true)

    expect(field.dots.length).toBeLessThanOrEqual(6200)
    expect(field.dots.some(dot => dot.presence > 0)).toBe(true)
    expect(field.dots.every(dot => dot.x > 10_000 || dot.presence === 0)).toBe(true)
    expect(field.dots.every(dot => dot.depth >= 0 && dot.depth <= 1)).toBe(true)
  })

  it('switches from the last frame and settles immediately for reduced motion', () => {
    const knot = layoutDotPattern('knot', 400, 400, 'medium', [])

    knot.project(0, 6, true)

    const orbit = layoutDotPattern('orbit', 400, 400, 'medium', [], knot.dots)
    const target = layoutDotPattern('orbit', 400, 400, 'medium', [])

    orbit.project(0, 6, false)

    expect(orbit.dots[0]?.x).toBe(knot.dots[0]?.x)

    orbit.project(0.36, 6, false)
    target.project(0, 6, true)

    expect(orbit.dots[0]?.x).not.toBe(target.dots[0]?.x)

    orbit.project(0, 6, true)

    expect(orbit.dots[0]?.x).toBeCloseTo(target.dots[0]?.x ?? 0)
  })

  it('skips hidden projections and restores the same frame before switching patterns', () => {
    const create = () => layoutDotPattern('orbit', 300, 300, 'low', [])
    const reduced = create()
    const full = create()
    reduced.project(0.03, 2, false, 0.35)
    full.project(0.03, 2, false)
    expect(reduced.dots.some((dot, i) => !dotDetailWeight(0.35, i) && dot.x === 0)).toBe(true)
    expect(reduced.dots.every((dot, i) => !dotDetailWeight(0.35, i) || dot.x === full.dots[i]?.x)).toBe(true)
    expect(reduced.transitionDots()).toEqual(full.dots)
    reduced.project(0, 3, true, 0.35)
    full.project(0, 3, true)
    expect(reduced.dots).toEqual(full.dots)
  })

  it('uses the existing lattice for missing and unknown names', () => {
    expect(normalizeLumenDotFieldPattern(undefined)).toBe('lattice')
    expect(normalizeLumenDotFieldPattern('knot'.repeat(100_000))).toBe('lattice')
  })
})
