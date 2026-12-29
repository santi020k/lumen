import { expect, test } from 'vitest'
import { skyDrift } from './sky-motion.js'

test('starts at the phase offset', () => {
  expect(skyDrift(0, 0, 10)).toBe(-0.5)
  expect(skyDrift(0, 0.5, 10)).toBe(0)
  expect(skyDrift(0, 0.25, 10)).toBeCloseTo(-0.25, 12)
})

test('wraps negative times into range', () => {
  expect(skyDrift(-2.5, 0, 10)).toBeCloseTo(0.25, 12)
  expect(skyDrift(-10, 0, 10)).toBe(-0.5)
  expect(skyDrift(-1e-17, 0, 1)).toBe(-0.5)
})

test('keeps 0.5 exclusive at cycle edges', () => {
  expect(skyDrift(10, 0, 10)).toBe(-0.5)
  expect(skyDrift(0, 1, 10)).toBe(-0.5)
  expect(skyDrift(9.999, 0, 10)).toBeLessThan(0.5)
})

test('repeats every period', () => {
  for (let cycle = -3; cycle <= 3; cycle++) {
    expect(skyDrift(3 + cycle * 8, 0.1, 8)).toBeCloseTo(skyDrift(3, 0.1, 8), 9)
  }
})

test('stays in range across many samples', () => {
  for (let time = -50; time <= 50; time += 0.37) {
    const value = skyDrift(time, 0.3, 7)

    expect(value).toBeGreaterThanOrEqual(-0.5)
    expect(value).toBeLessThan(0.5)
  }
})
