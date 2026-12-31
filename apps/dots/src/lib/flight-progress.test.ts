import { expect, test } from 'vitest'
import { followFlight } from './flight-progress.js'

test('moves part of the way toward the target in one frame', () => {
  const next = followFlight(0, 1, 16)

  expect(next).toBeGreaterThan(0)
  expect(next).toBeLessThan(1)
  expect(next).toBeCloseTo(1 - Math.exp(-16 / 85), 10)
})

test('reaches about 63% of the distance after one time constant', () => {
  expect(followFlight(2, 3, 85)).toBeCloseTo(2 + (1 - Math.exp(-1)), 10)
})

test('is independent of the frame rate', () => {
  let fast = 0
  let slow = 0

  for (let frame = 0; frame < 8; frame += 1) fast = followFlight(fast, 1, 8)
  for (let frame = 0; frame < 4; frame += 1) slow = followFlight(slow, 1, 16)

  expect(fast).toBeCloseTo(slow, 10)
})

test('never overshoots in either direction', () => {
  for (const elapsed of [1, 16, 85, 500, 10_000]) {
    expect(followFlight(0, 1, elapsed)).toBeLessThanOrEqual(1)
    expect(followFlight(1, 0, elapsed)).toBeGreaterThanOrEqual(0)
  }

  let value = 1.4

  for (let frame = 0; frame < 200; frame += 1) {
    const next = followFlight(value, 0, 16)

    expect(next).toBeLessThanOrEqual(value)
    expect(next).toBeGreaterThanOrEqual(0)
    value = next
  }

  expect(value).toBe(0)
})

test('settles exactly on the target within 0.001', () => {
  expect(followFlight(0.9995, 1, 1)).toBe(1)
  expect(followFlight(1.0009, 1, 0)).toBe(1)

  let value = 0
  let frames = 0

  while (value !== 1 && frames < 1000) {
    value = followFlight(value, 1, 16)
    frames += 1
  }

  expect(value).toBe(1)
  expect(frames).toBeLessThan(60)
})

test('snaps jumps longer than 1.5 chapters', () => {
  expect(followFlight(0, 1.6, 16)).toBe(1.6)
  expect(followFlight(4, 2, 16)).toBe(2)
  expect(followFlight(0, 1.5, 16)).toBeLessThan(1.5)
})

test('holds still when no time has passed or time runs backwards', () => {
  expect(followFlight(0.2, 1, 0)).toBe(0.2)
  expect(followFlight(0.2, 1, -16)).toBe(0.2)
  expect(followFlight(0.2, 1, Number.NaN)).toBe(0.2)
})

test('lands on the target after a very long frame', () => {
  expect(followFlight(0, 1, Number.POSITIVE_INFINITY)).toBe(1)
  expect(followFlight(0, 1, 5000)).toBe(1)
})

test('ignores non-finite inputs', () => {
  expect(followFlight(0.5, Number.NaN, 16)).toBe(0.5)
  expect(followFlight(Number.NaN, 2, 16)).toBe(2)
})
