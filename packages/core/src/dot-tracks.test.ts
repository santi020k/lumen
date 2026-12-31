import { expect, test } from 'vitest'
import { createDotRandom } from './dot-model.js'
import type { DotInk } from './dot-renderer.js'
import { createDotTracks } from './dot-tracks.js'

const dot = (x: number, y: number, paint = '#ff8000', radius = 2, alpha = 0.8): DotInk => ({
  x,
  y,
  radius,
  alpha,
  paint,
  shape: 'circle'
})
const hex = (value: number) => value.toString(16).padStart(2, '0')
// A 32 × 32 grid of cell centers in a 1024-pixel square, each with its own color.
const grid = Array.from({ length: 1024 }, (_, i) => {
  const column = i % 32
  const row = Math.floor(i / 32)
  return dot((column + 0.5) * 32, (row + 0.5) * 32, `#${hex(column * 8)}${hex(row * 8)}40`, 1 + (i % 3))
})
const shuffle = (items: readonly DotInk[], seed: number) => {
  const random = createDotRandom(seed)
  const copy = [...items]
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1))
    const a = copy[i]
    const b = copy[j]
    if (a && b) {
      copy[i] = b
      copy[j] = a
    }
  }
  return copy
}
const records = (tracks: Float32Array) =>
  Array.from({ length: tracks.length / 7 }, (_, i) => Array.from(tracks.subarray(i * 7, i * 7 + 7)))
const color = (track: number[]) => track.slice(4).join(',')

test('returns the same tracks for the same frame, with normalized positions and canvas radii', () => {
  const tracks = createDotTracks([dot(150, 50, '#Ff8000', 3, 0.5)], 300, 100, 1)
  expect(tracks).toHaveLength(7)
  const [x, y, radius, alpha, red, green, blue] = Array.from(tracks)
  expect([x, y, radius, alpha]).toEqual([0.5, 0.5, 3, 0.5])
  expect([red, green, blue]).toEqual([255, 128, 0])
  expect(createDotTracks(grid, 1024, 1024, 700)).toEqual(createDotTracks(grid, 1024, 1024, 700))
})

test('ranks dots by position, not input order, so track i stays the same dot', () => {
  for (const count of [100, 1024, 3000]) {
    const expected = createDotTracks(grid, 1024, 1024, count)
    expect(createDotTracks(shuffle(grid, 11), 1024, 1024, count)).toEqual(expected)
    expect(createDotTracks(shuffle(grid, 29), 1024, 1024, count)).toEqual(expected)
  }
  // Identical positions fall back to the other values of the dot.
  const stacked = [dot(10, 10, '#000001'), dot(10, 10, '#000002'), dot(10, 10, '#000001', 4)]
  expect(createDotTracks(shuffle(stacked, 3), 64, 64, 3)).toEqual(createDotTracks(stacked, 64, 64, 3))
})

test('consecutive tracks are neighbors, so morphs travel in coherent streams', () => {
  const tracks = records(createDotTracks(shuffle(grid, 5), 1024, 1024, 1024))
  expect(new Set(tracks.map(color)).size).toBe(1024)
  for (let i = 1; i < tracks.length; i++) {
    const [ax = 0, ay = 0] = tracks[i - 1] ?? []
    const [bx = 0, by = 0] = tracks[i] ?? []
    expect(Math.hypot(bx - ax, by - ay)).toBeLessThan(1 / 32 + 1e-6)
  }
})

test('fewer tracks take evenly spaced dots and keep their exact colors', () => {
  const sources = new Set(grid.map((_, i) => `${(i % 32) * 8},${Math.floor(i / 32) * 8},64`))
  const tracks = records(createDotTracks(grid, 1024, 1024, 100))
  expect(tracks).toHaveLength(100)
  expect(new Set(tracks.map(color)).size).toBe(100)
  for (const track of tracks) {
    expect(sources.has(color(track))).toBe(true)
    expect(track[3]).toBeCloseTo(0.8)
  }
  // The sample spans the whole artwork, not just one corner.
  const xs = tracks.map(track => track[0] ?? 0)
  const ys = tracks.map(track => track[1] ?? 0)
  expect(Math.min(...xs)).toBeLessThan(0.2)
  expect(Math.max(...xs)).toBeGreaterThan(0.8)
  expect(Math.min(...ys)).toBeLessThan(0.2)
  expect(Math.max(...ys)).toBeGreaterThan(0.8)
})

test('more tracks show every dot once and hide duplicates on top of it', () => {
  const small = Array.from({ length: 10 }, (_, i) => dot(i * 10 + 5, 20, `#10${hex(i)}20`, 2, 0.6))
  const tracks = records(createDotTracks(small, 100, 40, 25))
  expect(tracks).toHaveLength(25)
  const shown = tracks.filter(track => (track[3] ?? 0) > 0)
  expect(shown.map(color).sort()).toEqual(small.map((_, i) => `16,${i},32`).sort())
  for (const track of tracks.filter(item => item[3] === 0)) {
    const twin = shown.find(visible => visible[0] === track[0] && visible[1] === track[1])
    expect(twin && color(twin)).toBe(color(track))
  }
})

test('handles empty, invalid and oversized input', () => {
  for (const [width, height, count] of [
    [100, 100, 0],
    [100, 100, -4],
    [100, 100, Number.NaN],
    [100, 100, Number.POSITIVE_INFINITY],
    [0, 100, 10],
    [100, Number.NaN, 10],
    [-1, 100, 10]
  ] as const)
    expect(createDotTracks(grid, width, height, count)).toHaveLength(0)
  // No visible dots: every track rests at the center without drawing.
  expect(Array.from(createDotTracks([], 100, 100, 2))).toEqual([0.5, 0.5, 0, 0, 0, 0, 0, 0.5, 0.5, 0, 0, 0, 0, 0])
  const noise = [
    dot(Number.NaN, 4),
    dot(4, Number.POSITIVE_INFINITY),
    dot(4, 4, '#ff8000', 0),
    dot(4, 4, '#ff8000', Number.NaN),
    dot(4, 4, '#ff8000', 2, 0),
    dot(4, 4, 'red'),
    dot(4, 4, '#ff80zz'),
    dot(4, 4, '#ff800')
  ]
  const clean = [dot(10, 10), dot(30, 20, '#123456')]
  expect(createDotTracks([...noise, ...clean], 40, 40, 5)).toEqual(createDotTracks(clean, 40, 40, 5))
  expect(createDotTracks(noise, 40, 40, 1)[3]).toBe(0)
  expect(createDotTracks(grid, 1024, 1024, 1e9)).toHaveLength(24000 * 7)
  expect(createDotTracks(grid, 1024, 1024, 2.9)).toHaveLength(14)
})
