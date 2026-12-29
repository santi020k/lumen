import { rampDot as ramp } from '@santi020k/lumen-core/dot-model'
import { afterEach, expect, test, vi } from 'vitest'
import { type HeadingDot, packTitleDots, paintTitleDots } from './title-dots'
import { lumenColors } from './wordmark'

// Record the arcs each path receives and the state each fill uses.
class FakePath {
  arcs: [number, number, number][] = []
  moves = 0
  moveTo() {
    this.moves++
  }
  arc(x: number, y: number, radius: number) {
    this.arcs.push([x, y, radius])
  }
}

const fakeContext = () => {
  const fills: Array<{ path: FakePath; alpha: number; color: string }> = []
  let depth = 0
  const state = { globalAlpha: 1, fillStyle: '#000' }
  const ctx = Object.assign(state, {
    save: () => {
      depth++
    },
    restore: () => {
      depth--
    },
    fill: (path: unknown) => {
      if (!(path instanceof FakePath)) throw new Error('Expected a heading path')
      fills.push({ path, alpha: state.globalAlpha, color: state.fillStyle })
    }
  })
  return { ctx, fills, depth: () => depth }
}

// A heading of `count` dots in a row, in the heading's two inks.
const heading = (count: number): HeadingDot[] =>
  Array.from({ length: count }, (_, i) => ({
    x: 4 * (i % 200),
    y: 4 * Math.floor(i / 200),
    hue: i % 3 ? 'rgb(17,17,17)' : 'rgb(74,44,221)',
    delay: (0.22 * (i % 200)) / 200 + ((i * 37) % 26) / 100,
    phase: ((i * 53) % 628) / 100,
    depth: ((i * 71) % 100) / 100,
    size: 1.6
  }))

afterEach(() => {
  vi.unstubAllGlobals()
})

test('packing resolves each color once and keeps the flight tint of the original palette', () => {
  const packed = packTitleDots(heading(9))
  expect(packed.colors).toEqual([...lumenColors, 'rgb(74,44,221)', 'rgb(17,17,17)'])
  for (const [i, dot] of packed.dots.entries()) {
    const source = heading(9)[i]
    expect(packed.colors[dot.hue]).toBe(source?.hue)
    expect(packed.colors[dot.tint]).toBe(lumenColors[Math.floor((source?.depth ?? 0) * lumenColors.length)])
  }
})

test('a frame fills a few shared paths instead of one per dot', () => {
  vi.stubGlobal('Path2D', FakePath)
  const dots = packTitleDots(heading(4000))
  const { ctx, fills, depth } = fakeContext()
  const count = paintTitleDots(ctx, dots, 20, 40, 0.5, 1280, 800)
  const drawn = fills.reduce((sum, { path }) => sum + path.arcs.length, 0)
  expect(count).toBe(fills.length)
  expect(drawn).toBeGreaterThan(1000)
  // Two inks and four flight tints across at most 33 opacity steps.
  expect(fills.length).toBeLessThanOrEqual(6 * 33)
  expect(fills.length * 10).toBeLessThan(drawn)
  // Each dot starts its own subpath, so no stray line joins two circles.
  for (const { path } of fills) expect(path.moves).toBe(path.arcs.length)
  expect(depth()).toBe(0)
})

test('batched dots keep the position, radius, color and opacity of a per-dot drawing', () => {
  vi.stubGlobal('Path2D', FakePath)
  const source = heading(600)
  const dots = packTitleDots(source)
  const width = 900
  const height = 700
  for (const amount of [0.05, 0.3, 0.62, 0.9]) {
    const { ctx, fills } = fakeContext()
    paintTitleDots(ctx, dots, 10, 30, amount, width, height)
    const drawn = fills.flatMap(({ path, alpha, color }) => path.arcs.map(arc => ({ arc, alpha, color })))
    const strength = (1 - ramp(0.81, 1, amount)) * ramp(0, 0.11, amount)
    const expected = source.flatMap(dot => {
      const settle = ramp(dot.delay, dot.delay + 0.46, amount)
      const flight = 1 - settle
      const arc = dot.phase + flight * 2.8
      const x = 10 + dot.x + flight * (Math.sin(arc) * 0.36 + 0.15 - dot.depth * 0.3) * width
      const y = 30 + dot.y + flight * (0.14 + 0.42 * Math.cos(arc) + 0.18 * dot.depth) * height
      if (x < 0 || x > width || y < 0 || y > height) return []
      const color = settle > 0.72 ? dot.hue : lumenColors[Math.floor(dot.depth * lumenColors.length)]
      return [{ x, y, radius: dot.size * (0.6 + 0.4 * settle), alpha: strength * (0.72 + settle * 0.28), color }]
    })
    expect(drawn).toHaveLength(expected.length)
    const key = ([x, y]: readonly number[]) => `${(x ?? 0).toFixed(6)},${(y ?? 0).toFixed(6)}`
    const byPosition = new Map(drawn.map(entry => [key(entry.arc), entry]))
    for (const dot of expected) {
      const match = byPosition.get(key([dot.x, dot.y]))
      expect(match?.arc[2]).toBeCloseTo(dot.radius, 9)
      expect(match?.color).toBe(dot.color)
      // An opacity step changes a dot by under half a percent.
      expect(Math.abs((match?.alpha ?? 0) - dot.alpha)).toBeLessThanOrEqual(0.0044)
    }
  }
})

test('nothing is filled while the heading is fully faded', () => {
  vi.stubGlobal('Path2D', FakePath)
  const dots = packTitleDots(heading(50))
  for (const amount of [0, 1]) {
    const { ctx, fills } = fakeContext()
    expect(paintTitleDots(ctx, dots, 0, 0, amount, 800, 600)).toBe(0)
    expect(fills).toHaveLength(0)
  }
})
