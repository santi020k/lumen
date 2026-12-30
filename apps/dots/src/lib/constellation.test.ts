import { afterEach, expect, test, vi } from 'vitest'
import {
  buildsGradually,
  density,
  drain,
  lettering,
  particleSlice,
  particleSteps,
  particles,
  setPortrait
} from './constellation'

// A lettering mask with one inked block, so the title poses are real samples.
const stubMask = () => {
  const reads = vi.fn(() => {
    const data = new Uint8ClampedArray(1500 * 900 * 4)
    for (let y = 300; y < 600; y++) for (let x = 200; x < 1300; x++) data[(y * 1500 + x) * 4 + 3] = 255
    return { data }
  })
  const createElement = vi.fn(() => ({
    width: 0,
    height: 0,
    getContext: () => ({
      font: '',
      letterSpacing: '',
      measureText: (line: string) => ({ width: line.length * 180 }),
      translate: () => undefined,
      scale: () => undefined,
      fillText: () => undefined,
      getImageData: reads
    })
  }))
  vi.stubGlobal('document', { createElement })
  return { createElement, reads }
}

afterEach(() => {
  vi.unstubAllGlobals()
})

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

test('a stepped field build matches the field built at once', () => {
  stubMask()
  const steps = particleSteps(390, 844)
  let pauses = 0
  let step = steps.next()
  while (!step.done) {
    pauses++
    step = steps.next()
  }
  const stepped = step.done ? step.value : []
  const count = density(390)
  expect(stepped).toHaveLength(count)
  // Two pauses inside the lettering, one after it and one per later slice.
  expect(pauses).toBe(3 + Math.ceil(count / particleSlice) - 1)
  expect(stepped).toEqual(particles(390, 844))
  expect(stepped.slice(0, 3).map(({ stops }) => stops[0])).toEqual(
    lettering(['Lumen', 'Dots'], Math.min(390, 844 * 1.65) * 0.81, 844 * 0.46, count * 0.58).slice(0, 3)
  )
})

test('starting a field build does no work until the first step', () => {
  const { createElement, reads } = stubMask()
  const steps = particleSteps(1440, 900)
  expect(createElement).not.toHaveBeenCalled()
  steps.next()
  // The first step renders and reads the mask. Measuring and sampling wait for later steps.
  expect(reads).toHaveBeenCalledTimes(1)
  expect(drain(steps)).toHaveLength(density(1440))
})

test('only the start of a moving opening builds the field in the background', () => {
  const opening = { reduced: false, intro: 0, progress: 0 }
  expect(buildsGradually(opening, 0)).toBe(true)
  expect(buildsGradually({ ...opening, reduced: true }, 0)).toBe(false)
  expect(buildsGradually({ ...opening, intro: 0.2 }, 0)).toBe(false)
  expect(buildsGradually({ ...opening, progress: 3 }, 0)).toBe(false)
  expect(buildsGradually(opening, 0.4)).toBe(false)
})

test('a field build without a canvas context still yields every particle', () => {
  vi.stubGlobal('document', { createElement: () => ({ getContext: () => null }) })
  const field = particles(1440, 900)
  expect(field).toHaveLength(density(1440))
  expect(field.every(({ stops }) => stops.length === 8)).toBe(true)
})
