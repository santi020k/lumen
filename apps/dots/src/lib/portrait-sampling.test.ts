import { expect, test } from 'vitest'
import { type PortraitDot, samplePortrait } from './portrait-sampling.js'

type Rgba = [number, number, number, number?]

const image = (side: number, paint: (x: number, y: number) => Rgba) => {
  const data = new Uint8ClampedArray(side * side * 4)
  for (let y = 0; y < side; y++) {
    for (let x = 0; x < side; x++) {
      const [r, g, b, a = 255] = paint((x + 0.5) / side - 0.5, (y + 0.5) / side - 0.5)
      data.set([r, g, b, a], (y * side + x) * 4)
    }
  }
  return data
}

const skin: Rgba = [150, 110, 90]
const shadow: Rgba = [60, 30, 20]
const highlight: Rgba = [240, 200, 150]
const backdrop: Rgba = [245, 245, 245]
const mean = (values: number[]) => values.reduce((sum, value) => sum + value, 0) / values.length

const nearest = (dots: PortraitDot[]) =>
  dots.map((dot, i) => {
    let best = Number.POSITIVE_INFINITY
    for (const [j, other] of dots.entries()) {
      if (i !== j) best = Math.min(best, Math.hypot(dot.x - other.x, dot.y - other.y))
    }
    return best
  })

test('rejects empty, short or invalid input', () => {
  const pixels = image(10, () => skin)
  expect(samplePortrait(pixels, 0, 50)).toEqual([])
  expect(samplePortrait(pixels, 10, 0)).toEqual([])
  expect(samplePortrait(pixels, Number.NaN, 50)).toEqual([])
  expect(samplePortrait(pixels, 11, 50)).toEqual([])
  expect(
    samplePortrait(
      image(10, () => backdrop),
      10,
      50
    )
  ).toEqual([])
})

test('comes close to the requested count without exceeding it', () => {
  const pixels = image(120, () => skin)
  for (const count of [1, 50, 333, 1000, 4000]) {
    const dots = samplePortrait(pixels, 120, count)
    expect(dots.length).toBeLessThanOrEqual(count)
    expect(dots.length).toBeGreaterThanOrEqual(Math.floor(count * 0.85))
  }
  // Asking for more dots than subject pixels gives one dot per pixel.
  expect(
    samplePortrait(
      image(12, () => skin),
      12,
      10_000
    )
  ).toHaveLength(144)
})

test('is deterministic with unique, normalized positions and bounded values', () => {
  const pixels = image(160, (x, y) => {
    if (Math.hypot(x, y) >= 0.35) return backdrop
    return x < 0 ? shadow : highlight
  })
  const dots = samplePortrait(pixels, 160, 900)
  expect(dots.length).toBeGreaterThan(0)
  expect(samplePortrait(pixels, 160, 900)).toEqual(dots)
  expect(new Set(dots.map(dot => `${dot.x},${dot.y}`)).size).toBe(dots.length)
  for (const dot of dots) {
    expect(Math.abs(dot.x)).toBeLessThanOrEqual(0.5)
    expect(Math.abs(dot.y)).toBeLessThanOrEqual(0.5)
    expect(dot.tone).toBeGreaterThanOrEqual(0)
    expect(dot.tone).toBeLessThanOrEqual(1)
    expect(dot.size).toBeGreaterThanOrEqual(0.12)
    expect(dot.size).toBeLessThanOrEqual(0.6)
  }
})

test('drops the neutral bright backdrop and transparent pixels', () => {
  const pixels = image(120, (x, y) => {
    if (Math.hypot(x, y) < 0.3) return skin
    if (y < -0.4) return [170, 200, 250]
    return x < 0 ? backdrop : [skin[0], skin[1], skin[2], 0]
  })
  const dots = samplePortrait(pixels, 120, 600)
  expect(dots.length).toBeGreaterThan(400)
  for (const dot of dots) expect(Math.hypot(dot.x, dot.y)).toBeLessThan(0.31)
})

test('spaces dots evenly over a flat subject', () => {
  const count = 400
  const dots = samplePortrait(
    image(100, () => skin),
    100,
    count
  )
  const gaps = nearest(dots)
  const spacing = Math.sqrt(1 / count)
  expect(Math.min(...gaps)).toBeGreaterThan(spacing * 0.8)
  expect(Math.max(...gaps)).toBeLessThan(spacing * 1.25)
})

test('maps shadows to small low-tone dots and highlights to large high-tone dots', () => {
  const dots = samplePortrait(
    image(120, x => (x < 0 ? shadow : highlight)),
    120,
    500
  )
  const left = dots.filter(dot => dot.x < -0.1)
  const right = dots.filter(dot => dot.x > 0.1)
  expect(mean(left.map(dot => dot.tone))).toBeLessThan(0.05)
  expect(mean(right.map(dot => dot.tone))).toBeGreaterThan(0.95)
  expect(mean(left.map(dot => dot.size))).toBeLessThan(mean(right.map(dot => dot.size)))
})

test('keeps a hard luminance edge sharp instead of blurring it into gray', () => {
  // The boundary falls inside a column of cells, so averaging alone would give gray dots.
  const pixels = image(121, x => (x < 0.013 ? shadow : highlight))
  const dots = samplePortrait(pixels, 121, 400)
  for (const dot of dots) expect(dot.tone < 0.05 || dot.tone > 0.95).toBe(true)
})

test('handles large images without blowing up the sampling budget', () => {
  const side = 512
  const pixels = image(side, (x, y) => (Math.hypot(x, y) < 0.45 ? skin : backdrop))
  const dots = samplePortrait(pixels, side, 6000)
  expect(dots.length).toBeLessThanOrEqual(6000)
  expect(dots.length).toBeGreaterThan(5000)
})
