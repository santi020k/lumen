import { expect, test } from 'vitest'
import {
  dotDensityLimit,
  dotFrameAt,
  dotPlaybackPosition,
  dotProjectDuration,
  normalizeDotComposition,
  readDotProject
} from './dot-composition.js'
import { projectDot, sampleDotParticles } from './dot-points.js'

test('a project bounds untrusted timing, keys, colors, images and layers', () => {
  const scene = {
    pattern: 'galaxy',
    density: 99999999,
    seconds: 0,
    colors: ['url(bad)', '#cabbad'],
    levels: [Number.NaN, 2],
    pixels: '!'.repeat(100000),
    keyframes: Array.from({ length: 200 }, () => ({ property: 'gravity', value: 100 }))
  }
  const project = readDotProject({ scenes: Array(90).fill(scene), layers: Array(50).fill(scene) })
  expect(project.scenes).toHaveLength(6)
  expect(project.layers).toHaveLength(3)
  expect(project.scenes[0]).toMatchObject({ density: 4000, colors: ['#cabbad'], levels: [0, 1], pixels: '' })
  expect(project.scenes[0]?.keyframes).toHaveLength(36)
  expect(dotProjectDuration(project)).toBe(3)
  expect(readDotProject('{broken').scenes).toHaveLength(1)
})
test('animation properties interpolate independently and reverse and bounce at the boundaries', () => {
  const base = normalizeDotComposition({
    size: 1,
    keyframes: [
      { property: 'size', at: 0.8, value: 5 },
      { property: 'gravity', at: 0.4, value: 1 },
      { property: 'size', at: 0.4, value: 3 }
    ]
  })
  expect(dotFrameAt(base, 0.2)).toMatchObject({ size: 2, gravity: 0.5 })
  expect(dotFrameAt(base, 0.6).size).toBeCloseTo(4)
  expect(dotFrameAt(base, 1).gravity).toBe(1)
  expect(base.size).toBe(1)
  expect(dotPlaybackPosition(3, 4, 'reverse')).toBe(0.25)
  expect(dotPlaybackPosition(5, 4, 'ping-pong')).toBe(0.75)
  expect(dotPlaybackPosition(6, 4, 'loop')).toBe(0.5)
  expect(dotPlaybackPosition(8, 4, 'once')).toBe(1)
})
test('the ribbon accepts dense scenes and keyframes without changing existing geometry limits', () => {
  const scene = normalizeDotComposition({
    pattern: 'ribbon',
    density: 16800,
    keyframes: [{ property: 'density', at: 1, value: 999999 }]
  })
  expect(scene.density).toBe(16800)
  expect(dotDensityLimit(scene.pattern, scene.pixels)).toBe(20000)
  expect(dotFrameAt(scene, 1).density).toBe(20000)
  expect(normalizeDotComposition({ pattern: 'wave', density: 16800 }).density).toBe(4000)
  for (const count of [80, 550, scene.density]) {
    const points = sampleDotParticles(scene, count)
    const start = points.map((dot, i) => projectDot(scene, dot, i, count, 0, 2))
    expect(start.every(p => [p.x, p.y, p.z].every(Number.isFinite))).toBe(true)
    expect(start.some(p => p.x < -2)).toBe(true)
    expect(start.some(p => p.x > 2)).toBe(true)
    expect(points.some((dot, i) => projectDot(scene, dot, i, count, 1, 2).y !== start[i]?.y)).toBe(true)
  }
})

test('the same particle keeps its identity when changing geometry and depth', () => {
  const sphere = normalizeDotComposition({ pattern: 'sphere' })
  const ring = normalizeDotComposition({ pattern: 'torus' })
  const points = sampleDotParticles(sphere, 80)
  expect(sampleDotParticles(ring, 80)).toEqual(points)
  const point = points[40]
  if (!point) throw new Error('Missing particle')
  expect(projectDot(sphere, point, 40, 80, 0, 1)).not.toEqual(projectDot(ring, point, 40, 80, 1, 1))
})
