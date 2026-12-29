import { expect, test } from 'vitest'
import { meteorTime } from './meteor-time.js'

test('is idle between passes', () => {
  expect(meteorTime(0)).toBeUndefined()
  expect(meteorTime(3)).toBeUndefined()
  expect(meteorTime(7)).toBeUndefined()
  expect(meteorTime(11)).toBeUndefined()
})

test('reports each pass with its progress', () => {
  expect(meteorTime(0.4)?.index).toBe(0)
  expect(meteorTime(0.4)?.progress).toBeCloseTo(0, 12)
  expect(meteorTime(1.1)?.progress).toBeCloseTo(0.5, 12)
  expect(meteorTime(4.8)).toMatchObject({ index: 1 })
  expect(meteorTime(4.8)?.progress).toBeCloseTo(0.5, 12)
  expect(meteorTime(10.6)?.index).toBe(2)
  expect(meteorTime(10.6)?.progress).toBeCloseTo(1, 12)
})

test('loops every twelve seconds and wraps negative time', () => {
  expect(meteorTime(12.4)?.index).toBe(0)
  expect(meteorTime(12.4)?.progress).toBeCloseTo(0, 12)
  expect(meteorTime(-7.2)?.index).toBe(1)
  expect(meteorTime(Number.NaN)).toBeUndefined()
  expect(meteorTime(Number.POSITIVE_INFINITY)).toBeUndefined()
})
