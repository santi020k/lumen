import { expect, test } from 'vitest'
import { setPortrait } from './constellation'

test('loading a portrait updates only its own stop and hides unmatched particles', () => {
  const star = { x: 1, y: 2, size: 1 }
  const particle = () => ({ u: 0, v: 0, z: 0, part: 0, star, stops: [star, star, star, star] })
  const first = particle()
  const second = particle()
  const field = [first, second]

  setPortrait(field, [], 100)
  expect(first.stops[2]).toBe(star)
  setPortrait(field, [{ x: 0.25, y: -0.2, size: 1 }], 100)
  expect(first.stops[2]).toMatchObject({ x: 25, y: -20 })
  expect(second.stops[2]?.size).toBe(0)
  expect(first.stops[1]).toBe(star)
  expect(first.stops[3]).toBe(star)
})
