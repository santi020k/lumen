// @vitest-environment jsdom
import { expect, test, vi } from 'vitest'
import { flightGPU, flightResolution } from './flight-gpu.js'

test('retains every track and adjusts pixel density only after sustained pressure', () => {
  const scale = flightResolution()
  expect(scale(100)).toBe(2)
  expect(scale(170)).toBe(2)
  expect(scale(200)).toBe(2)
  expect(scale(230)).toBe(2)
  expect(scale(260)).toBe(1.5)
  for (let i = 1; i < 40; i++) expect(scale(260 + i * 17)).toBe(1.5)
  expect(scale(260 + 40 * 17)).toBe(2)
  for (let i = 1; i <= 8; i++) expect(scale(1000 + i * 500)).toBe(2)
})

test('prepares the next resolution without reallocating a visible flight', () => {
  const scale = flightResolution()
  for (let i = 1; i <= 10; i++) expect(scale(i * 17)).toBe(2)
  for (let i = 1; i <= 12; i++) expect(scale(170 + i * 33, true)).toBe(2)
  expect(scale(600)).toBe(1.5)
  for (let i = 1; i <= 45; i++) expect(scale(600 + i * 17, true)).toBe(1.5)
  expect(scale(1400)).toBe(2)
})

test('a blocked WebGL context keeps the canvas fallback available and releases its listeners', () => {
  const canvas = document.createElement('canvas')
  const context = vi.spyOn(canvas, 'getContext').mockReturnValue(null)
  const refresh = vi.fn()
  const flight = flightGPU(canvas, refresh)
  const seeds = [{ delay: 0, spread: 0, flare: 0, strand: 0 }]
  const frame = { width: 390, height: 844, progress: 0.5, intro: 1, reduced: false }
  flight.prepare(seeds, frame)
  flight.prepare(seeds, frame)
  expect(context).toHaveBeenCalledTimes(1)
  const scene = { width: 390, points: new Float32Array(7) }
  const rect = canvas.getBoundingClientRect()
  expect(flight.draw(frame, rect, scene, rect, scene, 0.5, 1, false)).toBe(false)
  expect(canvas.hidden).toBe(true)
  canvas.dispatchEvent(new Event('webglcontextlost'))
  canvas.dispatchEvent(new Event('webglcontextrestored'))
  expect(refresh).toHaveBeenCalledTimes(2)
  flight.dispose()
  canvas.dispatchEvent(new Event('webglcontextrestored'))
  expect(refresh).toHaveBeenCalledTimes(2)
})
