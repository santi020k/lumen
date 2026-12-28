import { describe, expect, it } from 'vitest'

import { radialReading } from './summary-charts.js'

describe('radial readings', () => {
  it('uses a shared scale for the fill and displayed percentage', () => {
    expect(radialReading({ label: 'Temperature', value: -5, min: -10, max: 10 })).toMatchObject({
      current: -5,
      percent: 25,
      text: '25%'
    })
  })

  it('clamps the visible and accessible values together', () => {
    expect(radialReading({ label: 'Seats', value: 12, max: 10, formatValue: n => String(n) })).toMatchObject({
      current: 10,
      percent: 100,
      text: '10'
    })
    expect(radialReading({ label: 'Seats', value: -1 })?.percent).toBe(0)
  })

  it('leaves invalid readings unavailable', () => {
    expect(radialReading({ label: 'Seats', value: Number.NaN })).toBeNull()
    expect(radialReading({ label: 'Seats', value: 1, max: 0 })).toBeNull()
  })
})
