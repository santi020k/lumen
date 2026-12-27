import { expect, test } from 'vitest'
import { flightPosition } from './scene-flight.js'

test('hands scenes back to their controls near each section and in the gallery', () => {
  for (const position of [0, 0.08, 0.9, 1, 1.1, 1.9, 2, 2.6, 3]) {
    expect(flightPosition(position)).toBeUndefined()
  }
})

test('maps the same scroll distance to the same particles on either leg and in reverse', () => {
  for (const offset of [0.06, 0.38, 0.67, 0.38, 0.06]) {
    const first = flightPosition(0.1 + offset)
    const second = flightPosition(1.12 + offset)
    expect(first?.leg).toBe(1)
    expect(second?.leg).toBe(2)
    expect(first?.t).toBeCloseTo(offset / 0.745)
    expect(second?.t).toBeCloseTo(offset / 0.745)
  }
})
