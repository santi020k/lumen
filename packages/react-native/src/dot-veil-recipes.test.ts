import { describe, expect, test as it } from 'vitest'

import {
  createLumenDotVeilDrift,
  createLumenDotVeilGroups,
  createLumenDotVeilRings,
  createLumenDotVeilStill,
  layoutLumenDotVeil,
  lumenDotVeilGatherEasing,
  lumenDotVeilMotion,
  needsLumenDotVeilMeasure,
  openLumenDotVeil,
  resolveLumenDotVeilLabels,
  resolveLumenDotVeilOrigin,
  resolveLumenDotVeilReach
} from './dot-veil-recipes.js'

describe('layoutLumenDotVeil', () => {
  it('covers the box with dots inside it', () => {
    const layout = layoutLumenDotVeil(200, 60)

    expect(layout.dots.length).toBeGreaterThan(100)

    for (const { x, y } of layout.dots) {
      expect(x).toBeGreaterThanOrEqual(0)
      expect(x).toBeLessThanOrEqual(200)
      expect(y).toBeGreaterThanOrEqual(0)
      expect(y).toBeLessThanOrEqual(60)
    }
  })

  it('is the same for the same size', () => {
    expect(layoutLumenDotVeil(120, 40)).toEqual(layoutLumenDotVeil(120, 40))
  })

  it('caps the dots of a large box by widening the gap', () => {
    const layout = layoutLumenDotVeil(4000, 4000)

    expect(layout.dots.length).toBeLessThanOrEqual(2600)
    expect(layout.gap).toBeGreaterThan(4.2)
  })

  it('keeps a limit of one dot', () => {
    expect(layoutLumenDotVeil(1e9, 1e9, 1).dots).toHaveLength(1)
  })

  it('draws nothing for an empty or broken size', () => {
    for (const [width, height] of [
      [0, 10],
      [10, 0],
      [-5, 10],
      [Number.NaN, 10],
      [Number.POSITIVE_INFINITY, 10]
    ] as const)
      expect(layoutLumenDotVeil(width, height).dots).toEqual([])
  })
})

describe('veil layers', () => {
  const layout = layoutLumenDotVeil(240, 80)

  it('splits every dot into drifting groups', () => {
    const groups = createLumenDotVeilGroups(layout)

    expect(groups.length).toBeGreaterThan(1)
    expect(new Set(groups.map(({ key }) => key)).size).toBe(groups.length)

    for (const { paths, phase } of groups) {
      expect(paths.length).toBeGreaterThan(0)
      expect(phase).toBeGreaterThanOrEqual(0)
      expect(phase).toBeLessThan(1)
    }
  })

  it('draws one still layer for reduced motion', () => {
    const still = createLumenDotVeilStill(layout)

    expect(still?.paths.every(({ role }) => role === 'tone')).toBe(true)
    expect(createLumenDotVeilStill(layoutLumenDotVeil(0, 0))).toBeUndefined()
  })

  it('drifts within half a gap and never fades out completely', () => {
    const drift = createLumenDotVeilDrift(0.3, layout.gap)

    for (const value of [...drift.x.outputRange, ...drift.y.outputRange])
      expect(Math.abs(value)).toBeLessThanOrEqual(layout.gap * 0.5 + 1e-3)

    expect(Math.min(...drift.opacity.outputRange)).toBeGreaterThanOrEqual(0.55)
  })
})

describe('opening', () => {
  it('starts below zero and ends past the reach', () => {
    expect(openLumenDotVeil(0, 100)).toBeLessThan(0)
    expect(openLumenDotVeil(lumenDotVeilMotion.openSeconds, 100)).toBeGreaterThan(100)
    expect(openLumenDotVeil(10, 100)).toBe(openLumenDotVeil(lumenDotVeilMotion.openSeconds, 100))
  })

  it('measures the reach to the farthest corner', () => {
    expect(resolveLumenDotVeilReach({ x: 0, y: 0 }, 30, 40)).toBe(50)
    expect(resolveLumenDotVeilReach({ x: 15, y: 40 }, 30, 40)).toBeCloseTo(Math.hypot(15, 40))
  })

  it('starts at the press, else toward the toggle, else above the bottom edge', () => {
    expect(resolveLumenDotVeilOrigin(100, 50, { x: 20, y: 10 }, { x: 0, y: 80 })).toEqual({ x: 20, y: 10 })
    expect(resolveLumenDotVeilOrigin(100, 50, undefined, { x: 30, y: 80 })).toEqual({ x: 30, y: 50 })
    expect(resolveLumenDotVeilOrigin(100, 50)).toEqual({ x: 50, y: 50 })
  })

  it('keeps a broken point inside the box', () => {
    expect(resolveLumenDotVeilOrigin(100, 50, { x: Number.NaN, y: -20 })).toEqual({ x: 50, y: 0 })
    expect(resolveLumenDotVeilOrigin(Number.NaN, -1, { x: 10, y: 10 })).toEqual({ x: 0, y: 0 })
  })

  it('clears the rings nearest the origin first and every ring by the end', () => {
    const layout = layoutLumenDotVeil(300, 90)
    const rings = createLumenDotVeilRings(layout, { x: 0, y: 0 })

    expect(rings.length).toBeGreaterThanOrEqual(4)

    const fadeTime = ({ opacity }: (typeof rings)[number]): number =>
      opacity.inputRange[opacity.outputRange.findIndex(value => value < 0.5)] ?? 1

    const times = rings.map(fadeTime)

    for (let index = 1; index < times.length; index += 1)
      expect(times[index]).toBeGreaterThanOrEqual(times[index - 1] ?? 0)

    for (const { opacity, scale } of rings) {
      expect(opacity.outputRange[0]).toBe(1)
      expect(opacity.outputRange.at(-1)).toBe(0)
      expect(Math.min(...scale.outputRange)).toBeGreaterThanOrEqual(1)
    }
  })

  it('has no rings without dots', () => {
    expect(createLumenDotVeilRings(layoutLumenDotVeil(0, 0), { x: 0, y: 0 })).toEqual([])
  })

  it('gathers from 0 to 1 and slows down', () => {
    expect(lumenDotVeilGatherEasing(0)).toBe(0)
    expect(lumenDotVeilGatherEasing(1)).toBeCloseTo(1)
    expect(lumenDotVeilGatherEasing(0.25)).toBeGreaterThan(0.25)
    expect(lumenDotVeilGatherEasing(2)).toBeCloseTo(1)
  })
})

describe('resolveLumenDotVeilLabels', () => {
  it('names what the veil covers', () => {
    expect(resolveLumenDotVeilLabels('the ending')).toEqual({ hide: 'Hide the ending', show: 'Show the ending' })
  })

  it('takes translated copy and keeps the default for blank copy', () => {
    expect(resolveLumenDotVeilLabels('la contraseña', { hide: ' ', show: 'Mostrar {label}' })).toEqual({
      hide: 'Hide la contraseña',
      show: 'Mostrar la contraseña'
    })
  })

  it('fills every placeholder of a long template in one pass', () => {
    const template = '{label}'.repeat(50_000)
    const started = performance.now()
    const { show } = resolveLumenDotVeilLabels('x', { show: template })

    expect(show).toBe('x'.repeat(50_000))
    expect(performance.now() - started).toBeLessThan(500)
  })
})

describe('needsLumenDotVeilMeasure', () => {
  it('measures content that was never measured or whose width changed', () => {
    expect(needsLumenDotVeilMeasure(undefined, 0)).toBe(true)
    expect(needsLumenDotVeilMeasure({ height: 40, width: 200 }, 200.2)).toBe(false)
    expect(needsLumenDotVeilMeasure({ height: 40, width: 200 }, 320)).toBe(true)
    expect(needsLumenDotVeilMeasure({ height: 40, width: 200 }, 0)).toBe(false)
  })
})
