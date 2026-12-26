import {
  createDotRandom,
  dotFieldMotion,
  dotShapeMotion,
  dotSurfaceScatter,
  gatherDotShape,
  moveDotShapeDot,
  pulseDotStatus
} from '@santi020k/lumen-core/dot-model'
import { describe, expect, test as it } from 'vitest'

import {
  createLumenDotFieldFade,
  createLumenDotFieldFrame,
  createLumenDotFieldRipple,
  isLumenDotTap,
  layoutLumenDotField,
  liftLumenDotFieldLoop,
  lumenDotFieldFrames,
  resolveLumenDotQuietRects
} from './dot-field-recipes.js'
import {
  createLumenDotBatch,
  lumenDotMaxPixels,
  resolveLumenDotBox,
  resolveLumenDotColors,
  resolveLumenDotLayerFrame,
  resolveLumenDotLayerScale
} from './dot-recipes.js'
import {
  createLumenDotShapeGrid,
  drawLumenDotShape,
  hasLumenDotShapeInk,
  layoutLumenDotShape,
  lumenDotShapeFlightSeconds,
  normalizeLumenDotShapeCount,
  parseLumenDotViewBox,
  sampleLumenDotShapeGrid
} from './dot-shape-recipes.js'
import {
  createLumenDotStatusPulse,
  createLumenDotStatusSettle,
  layoutLumenDotStatus,
  resolveLumenDotStatusRest,
  settleLumenDotStatus
} from './dot-status-recipes.js'
import {
  createLumenDotSurfaceBands,
  createLumenDotSurfaceCells,
  createLumenDotSurfaceDrift,
  createLumenDotSurfaceLooseness,
  createLumenDotSurfaceStill,
  layoutLumenDotSurface,
  lumenDotSurfaceShake,
  readLumenDotSurfaceScatter,
  resolveLumenDotSurfaceScale,
  resolveLumenDotSurfaceTiming
} from './dot-surface-recipes.js'
import { createLumenTheme } from './theme.js'

const countDots = (paths: readonly { d: string }[]): number =>
  paths.reduce((total, { d }) => total + d.split('M').length - 1, 0)

describe('dot layers', () => {
  it('shares one path between dots of a color and opacity step', () => {
    const batch = createLumenDotBatch()

    batch.add('tone', 0.5, 10, 10, 2)
    batch.add('tone', 0.51, 20, 10, 2)
    batch.add('quiet', 0.5, 30, 10, 2)
    batch.add('tone', 0.9, 40, 10, 2, 0.5, 1)
    // Too small or too faint to see.
    batch.add('tone', 0.5, 50, 10, 0.1)
    batch.add('tone', 0.01, 60, 10, 2)

    const paths = batch.paths()

    expect(paths.map(({ opacity, role }) => [role, opacity])).toEqual([
      ['tone', 0.5],
      ['quiet', 0.5],
      ['tone', 0.9]
    ])
    expect(countDots(paths)).toBe(4)
    expect(paths[0]?.d).toBe('M10 10m-2 0a2 2 0 0 1 4 0a2 2 0 0 1 -4 0M20 10m-2 0a2 2 0 0 1 4 0a2 2 0 0 1 -4 0')
  })

  it('bounds bitmaps by sharpness and by total pixels', () => {
    const field = Array.from({ length: 8 }, () => ({ height: 320, width: 390 }))
    const scale = resolveLumenDotLayerScale(field, 3)

    // Two pixels a point on a three-pixel screen: 16 MB for the whole wave.
    expect(scale).toBeCloseTo(2 / 3)
    expect(8 * 390 * 320 * (scale * 3) ** 2 * 4).toBeCloseTo(15_974_400)

    const tablet = Array.from({ length: 8 }, () => ({ height: 1024, width: 1366 }))

    expect(8 * 1366 * 1024 * (resolveLumenDotLayerScale(tablet, 2) * 2) ** 2).toBeCloseTo(lumenDotMaxPixels)
    expect(resolveLumenDotLayerScale(field, 1)).toBe(1)
    expect(resolveLumenDotLayerScale([], 3)).toBe(1)
  })

  it('centers a smaller drawing on its box before scaling it back', () => {
    const box = resolveLumenDotBox(
      [
        { x: 10, y: 20 },
        { x: 50, y: 40 }
      ],
      10
    )

    expect(box).toEqual({ height: 40, width: 60, x: 0, y: 10 })
    expect(resolveLumenDotLayerFrame({ height: 40, width: 60, x: 0, y: 10 }, 0.5)).toEqual({
      height: 20,
      left: 15,
      top: 20,
      transform: [{ scale: 2 }],
      viewBox: '0 10 60 40',
      width: 30
    })
    expect(resolveLumenDotBox([], 10)).toBeUndefined()
  })

  it('takes every color from the theme', () => {
    const { colors } = createLumenTheme('light')

    expect(resolveLumenDotColors(colors, 'brand')).toMatchObject({
      quiet: colors.inkMuted,
      second: colors.accent,
      spark: colors.inkSoft,
      tone: colors.brand
    })
    expect(resolveLumenDotColors(colors, 'accent')).toMatchObject({ second: colors.brand, tone: colors.accent })
    expect(resolveLumenDotColors(colors, 'neutral')).toMatchObject({ spark: colors.brand, tone: colors.inkSoft })
  })
})

describe('dot field', () => {
  const field = layoutLumenDotField(390, 320, 'medium', [])

  it('meets its first frame at the end of the loop', () => {
    for (const { x, y } of field.dots)
      expect(liftLumenDotFieldLoop(x, y, 1)).toBeCloseTo(liftLumenDotFieldLoop(x, y, 0), 3)
  })

  it('draws every dot in every frame', () => {
    for (let frame = 0; frame < lumenDotFieldFrames; frame += 1) {
      const paths = createLumenDotFieldFrame(field, frame / lumenDotFieldFrames)

      expect(countDots(paths)).toBeGreaterThan(field.dots.length * 0.9)
      expect(new Set(paths.map(({ role }) => role))).toEqual(new Set(['quiet', 'tone']))
    }
  })

  it('shows two neighboring frames at a time and starts over without a cut', () => {
    const fades = Array.from({ length: lumenDotFieldFrames }, (_, frame) => createLumenDotFieldFade(frame))
    const samples = fades[0]?.inputRange.length ?? 0

    for (let sample = 0; sample < samples; sample += 1) {
      const visible = fades.map(({ outputRange }) => outputRange[sample] ?? 0).filter(opacity => opacity > 0)

      expect(visible.length).toBeLessThanOrEqual(2)
      expect(visible.reduce((total, opacity) => total + opacity, 0)).toBeGreaterThanOrEqual(1)
    }

    for (const { outputRange } of fades) expect(outputRange.at(-1)).toBe(outputRange[0])
  })

  it('stays a phone screen of dots on a large surface', () => {
    expect(layoutLumenDotField(1366, 1024, 'high', []).dots.length).toBeLessThanOrEqual(1600)
  })

  it('sorts a ripple into rings that fade in from the press outward and end invisible', () => {
    const { rings, seconds } = createLumenDotFieldRipple(field, 60, 60)
    const peaks = rings.map(({ fade }) => fade.outputRange.indexOf(Math.max(...fade.outputRange)))

    expect(rings.length).toBeGreaterThan(4)
    expect(rings.length).toBeLessThanOrEqual(12)
    expect([...peaks].sort((first, second) => first - second)).toEqual(peaks)
    expect(seconds).toBeLessThanOrEqual(dotFieldMotion.rippleSeconds)

    for (const { fade } of rings) expect(fade.outputRange.at(-1)).toBe(0)

    expect(rings.reduce((total, { paths }) => total + countDots(paths), 0)).toBeLessThanOrEqual(field.dots.length)
  })

  it('keeps the dots away from the frame of the content', () => {
    const quiet = resolveLumenDotQuietRects({ height: 60, width: 160, x: 115, y: 130 })
    const calm = layoutLumenDotField(390, 320, 'medium', quiet)

    expect(calm.dots.some(({ x, y }) => x > 115 && x < 275 && y > 130 && y < 190)).toBe(false)
    expect(resolveLumenDotQuietRects({ height: 0, width: 160, x: 0, y: 0 })).toEqual([])
    expect(resolveLumenDotQuietRects(undefined)).toEqual([])
  })

  it('tells a tap from a scroll or a long press', () => {
    const start = { at: 0, x: 10, y: 10 }

    expect(isLumenDotTap(start, { at: 120, x: 13, y: 12 })).toBe(true)
    expect(isLumenDotTap(start, { at: 120, x: 10, y: 40 })).toBe(false)
    expect(isLumenDotTap(start, { at: 900, x: 10, y: 10 })).toBe(false)
    expect(isLumenDotTap(undefined, start)).toBe(false)
  })
})

describe('dot surface', () => {
  const surface = layoutLumenDotSurface(320, 200, 12)

  it('gives every loose dot to one cell and every settled dot to one band', () => {
    const cells = createLumenDotSurfaceCells(surface)

    expect(countDots(cells.flatMap(({ paths }) => paths))).toBeGreaterThan(surface.dots.length * 0.95)
    expect(countDots(createLumenDotSurfaceBands(surface, 'ready').flatMap(({ paths }) => paths))).toBe(
      surface.dots.length
    )
    expect(cells.length).toBeLessThanOrEqual(27)
    expect(new Set(cells.map(({ key }) => key)).size).toBe(cells.length)
  })

  it('mixes neighboring bands of the lattice, so none lets go as a block', () => {
    const bands = createLumenDotSurfaceBands(surface, 'ready')

    expect(bands.length).toBeGreaterThan(1)

    bands.slice(1).forEach(({ box }, index) => {
      const before = bands[index]?.box

      expect((before?.x ?? 0) + (before?.width ?? 0)).toBeGreaterThan(box.x + box.width * 0.3)
    })
  })

  it('keeps every layer of a surface within the bitmap budget', () => {
    for (const [width, height] of [
      [160, 60],
      [320, 200],
      [358, 420],
      [700, 500]
    ] as const) {
      const layout = layoutLumenDotSurface(width, height, 12)
      const layers = [...createLumenDotSurfaceCells(layout), ...createLumenDotSurfaceBands(layout, 'ready')]
      const area = layers.reduce((total, { box }) => total + box.width * box.height, 0)

      expect(area * (resolveLumenDotSurfaceScale(layout, 3) * 3) ** 2).toBeLessThanOrEqual(lumenDotMaxPixels)
    }
  })

  it('settles in the tone and fails in the danger color', () => {
    const roles = (status: 'error' | 'ready'): Set<string> =>
      new Set(createLumenDotSurfaceBands(surface, status).flatMap(({ paths }) => paths.map(({ role }) => role)))

    expect(roles('ready')).toEqual(new Set(['tone']))
    expect(roles('error')).toEqual(new Set(['danger']))
    expect(new Set(createLumenDotSurfaceStill(surface, 'error')?.paths.map(({ role }) => role))).toEqual(
      new Set(['danger'])
    )
    expect(new Set(createLumenDotSurfaceStill(surface, 'pending')?.paths.map(({ role }) => role))).toEqual(
      new Set(['second', 'spark', 'tone'])
    )
  })

  it('lets the right edge go first', () => {
    const left = createLumenDotSurfaceLooseness(0.1)
    const right = createLumenDotSurfaceLooseness(0.9)

    expect(right.from).toBeLessThan(left.from)
    expect(right.to).toBeLessThan(left.to)
    expect(left.to).toBeLessThanOrEqual(1)
  })

  it('drifts within a gap and repeats without a jump', () => {
    for (const cell of createLumenDotSurfaceCells(surface)) {
      const { opacity, x, y } = createLumenDotSurfaceDrift(cell, surface.gap)

      for (const { outputRange } of [opacity, x, y]) expect(outputRange.at(-1)).toBeCloseTo(outputRange[0] ?? 0, 3)

      expect(Math.max(...x.outputRange.map(Math.abs))).toBeLessThan(surface.gap * 1.5)
    }

    expect(lumenDotSurfaceShake.outputRange.at(-1)).toBe(0)
  })

  it('follows the scatter of the web engine and shows the content once it is nearly settled', () => {
    const { easing, milliseconds, shownAfter } = resolveLumenDotSurfaceTiming(1, 'ready')

    expect(easing(0)).toBe(0)
    expect(easing(1)).toBeCloseTo(1)
    expect(milliseconds).toBeGreaterThan(2500)
    expect(shownAfter).toBeCloseTo((Math.log(5) / 2.2) * 1000)
    expect(readLumenDotSurfaceScatter({ from: 1, startedAt: 0, status: 'ready' }, shownAfter)).toBeCloseTo(0.2)
    expect(readLumenDotSurfaceScatter({ from: 1, startedAt: 0, status: 'error' }, 60_000)).toBeCloseTo(
      dotSurfaceScatter.error
    )
    expect(resolveLumenDotSurfaceTiming(0, 'ready')).toMatchObject({ milliseconds: 0, shownAfter: 0 })
  })
})

describe('dot status', () => {
  it('places the lattice at the three sizes', () => {
    expect(layoutLumenDotStatus('ripple', 'sm').cells.flatMap(({ dots }) => dots)).toHaveLength(25)
    expect(layoutLumenDotStatus('orbit', 'md')).toMatchObject({ dimension: 48, steps: 16 })

    const { cells, diameter, dimension } = layoutLumenDotStatus('scan', 'lg')

    expect(cells.flatMap(({ dots }) => dots)).toHaveLength(81)

    for (const { left, top } of cells.flatMap(({ dots }) => dots)) {
      expect(left).toBeGreaterThanOrEqual(0)
      expect(top + diameter).toBeLessThanOrEqual(dimension)
    }
  })

  it('samples the shared pulse without a jump at the end of the loop', () => {
    const { inputRange, outputRange } = createLumenDotStatusPulse(3, 13)

    expect(outputRange.at(-1)).toBeCloseTo(outputRange[0] ?? 0, 3)
    expect(outputRange[10]).toBeCloseTo(pulseDotStatus(3, 13, (inputRange[10] ?? 0) * 1.6) / 0.92, 3)
  })

  it('overshoots like the web transition and lands exactly', () => {
    const { fade, grow } = createLumenDotStatusSettle(4, 13)

    expect(Math.max(...grow.outputRange)).toBeGreaterThan(1.05)
    expect([grow.outputRange[0], grow.outputRange.at(-1)]).toEqual([0, 1])
    expect([fade.outputRange[0], fade.outputRange.at(-1)]).toEqual([0, 1])
    expect(settleLumenDotStatus(-1)).toBe(0)
    expect(settleLumenDotStatus(2)).toBe(1)
  })

  it('rests on the mark, or on a gradient of sizes while pending', () => {
    const mark = { error: false, step: 3, success: true }

    expect(resolveLumenDotStatusRest('success', mark, 13)).toEqual({ opacity: 1, scale: 1 })
    expect(resolveLumenDotStatusRest('error', mark, 13).opacity).toBe(0.35)
    expect(resolveLumenDotStatusRest('pending', { ...mark, step: 9 }, 13).scale).toBeGreaterThan(
      resolveLumenDotStatusRest('pending', mark, 13).scale
    )
  })
})

describe('dot shape', () => {
  const size = { height: 77, width: 180 }
  const isInRing = (x: number, y: number): boolean => Math.abs(Math.hypot(x - 90, y - 38) - 26) < 7

  const read = (mask: (x: number, y: number) => boolean): ReturnType<typeof createLumenDotShapeGrid> => {
    const grid = createLumenDotShapeGrid(size)

    expect(sampleLumenDotShapeGrid(grid, mask, () => true)).toBe(true)

    return grid
  }

  it('reads the outline once, in slices, with a bounded number of calls', () => {
    const grid = createLumenDotShapeGrid({ height: 600, width: 2000 })
    let calls = 0
    let slices = 0

    const mask = (): boolean => {
      calls += 1

      return true
    }

    for (let isDone = false; !isDone; slices += 1) {
      const end = calls + 200

      isDone = sampleLumenDotShapeGrid(grid, mask, () => calls < end)
    }

    expect(slices).toBeGreaterThan(20)
    expect(calls).toBe(grid.columns * grid.rows)
    expect(calls).toBeLessThan(5300)
  })

  it('keeps dots inside the outline and tightens them to an exact count', () => {
    const grid = read(isInRing)
    const free = layoutLumenDotShape(grid, 64, undefined)
    const exact = layoutLumenDotShape(grid, 64, 300)

    expect(free.points.length).toBeGreaterThan(100)
    expect(exact.points).toHaveLength(300)

    for (const { x, y } of exact.points) expect(Math.abs(Math.hypot(x - 90, y - 38) - 26)).toBeLessThan(8)
  })

  it('caps a shape without a count, because every dot is drawn in each frame of a flight', () => {
    expect(
      layoutLumenDotShape(
        read(() => true),
        24,
        undefined
      ).points.length
    ).toBeLessThanOrEqual(1200)
    expect(
      layoutLumenDotShape(
        read(() => true),
        24,
        2000
      ).points
    ).toHaveLength(2000)
  })

  it('notices an outline that does not answer yet', () => {
    expect(hasLumenDotShapeInk(() => false, size)).toBe(false)
    expect(hasLumenDotShapeInk(isInRing, size)).toBe(true)
  })

  it('clamps an untrusted count and view box', () => {
    expect(normalizeLumenDotShapeCount(12)).toBe(40)
    expect(normalizeLumenDotShapeCount(128.4)).toBe(128)
    expect(normalizeLumenDotShapeCount(1e9)).toBe(5000)
    expect(normalizeLumenDotShapeCount(Number.NaN)).toBeUndefined()
    expect(normalizeLumenDotShapeCount(-4)).toBeUndefined()
    expect(parseLumenDotViewBox(' 1,2 30 40 ')).toEqual([1, 2, 30, 40])
    expect(parseLumenDotViewBox('0 0 0 40')).toEqual([0, 0, 24, 24])
    expect(parseLumenDotViewBox('0 0 24')).toEqual([0, 0, 24, 24])
    expect(parseLumenDotViewBox(' '.repeat(200_000))).toEqual([0, 0, 24, 24])
  })

  it('writes one round-capped point for each dot, in one path for each opacity', () => {
    const place = { bend: 0, delay: 0, fromX: 0, fromY: 0, homeX: 0, homeY: 0, pushX: 0, pushY: 0 }
    const dot = { ...place, opacity: 1, x: 1.26, y: 2 }

    expect(drawLumenDotShape([dot, { ...dot, x: 5 }])).toEqual([{ d: 'M1.3 2h.01M5 2h.01', opacity: 1 }])

    expect(drawLumenDotShape([dot, { ...dot, opacity: 0.51, x: 5 }, { ...dot, opacity: 0.01 }])).toEqual([
      { d: 'M1.3 2h.01', opacity: 1 },
      { d: 'M5 2h.01', opacity: 0.5 }
    ])

    expect(dotShapeMotion.flightSeconds).toBeLessThan(2)
  })

  it('leaves out new dots until they set off, and draws a later shape at full opacity', () => {
    const size = { height: 40, width: 80 }
    const random = createDotRandom(11)
    const row = (length: number, y: number) => Array.from({ length }, (_, x) => ({ x, y }))
    const first = gatherDotShape(row(80, 20), [], size, random)

    expect(first.every(dot => dot.opacity === 0)).toBe(true)
    expect(drawLumenDotShape(first)).toEqual([])

    for (const dot of first) moveDotShapeDot(dot, 0.5)

    expect(drawLumenDotShape(first).length).toBeGreaterThan(1)

    for (const dot of first) moveDotShapeDot(dot, lumenDotShapeFlightSeconds)

    const later = gatherDotShape(row(90, 5), first, size, random)

    for (const dot of later) moveDotShapeDot(dot, 0)

    expect(drawLumenDotShape(later).map(stroke => stroke.opacity)).toEqual([1])
  })
})
