import { expect, test } from 'vitest'
import { hoverMotion } from './hover-motion.js'

const samples = (from: number, to: number, step: number): number[] => {
  const times: number[] = []

  for (let time = from; time <= to; time += step) times.push(time)

  return times
}

test('starts at rest', () => {
  const pose = hoverMotion(0)

  expect(pose.x).toBeCloseTo(0, 12)
  expect(pose.y).toBeCloseTo(0, 12)
  expect(pose.pitch).toBeCloseTo(0, 12)
  expect(pose.beat).toBeCloseTo(0, 12)
})

test('stays within the drift, pitch and beat bounds', () => {
  for (const time of samples(0, 30, 0.05)) {
    const pose = hoverMotion(time)

    expect(Math.abs(pose.x)).toBeLessThanOrEqual(0.045)
    expect(Math.abs(pose.y)).toBeLessThanOrEqual(0.035)
    expect(Math.abs(pose.pitch)).toBeLessThanOrEqual(0.05)
    expect(Math.abs(pose.beat)).toBeLessThanOrEqual(1)
  }
})

test('beats at about 3 Hz', () => {
  expect(hoverMotion(1 / 12).beat).toBeCloseTo(1, 10)
  expect(hoverMotion(1 / 3).beat).toBeCloseTo(0, 10)
  expect(hoverMotion(0.25).beat).toBeCloseTo(-1, 10)
})

test('drifts smoothly between frames', () => {
  for (const time of samples(0, 20, 1 / 60)) {
    const now = hoverMotion(time)
    const next = hoverMotion(time + 1 / 60)

    expect(Math.abs(next.x - now.x)).toBeLessThan(0.005)
    expect(Math.abs(next.y - now.y)).toBeLessThan(0.005)
    expect(Math.abs(next.pitch - now.pitch)).toBeLessThan(0.005)
  }
})

test('alternates pauses with small darts', () => {
  const speeds = samples(0, 10, 0.05).map(time => {
    const now = hoverMotion(time)
    const next = hoverMotion(time + 0.05)

    return Math.hypot(next.x - now.x, next.y - now.y) / 0.05
  })

  expect(Math.min(...speeds)).toBeLessThan(Math.max(...speeds) / 5)
})

test('rests for non-finite time', () => {
  expect(hoverMotion(Number.NaN)).toEqual({ x: 0, y: 0, pitch: 0, beat: 0 })
})
