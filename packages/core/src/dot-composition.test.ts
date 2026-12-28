// @vitest-environment jsdom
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
import { createDotRenderer } from './dot-renderer.js'

const noop = () => undefined
const stubCanvas = (width: number, height: number) => {
  const canvas = document.createElement('canvas')
  canvas.width = width
  canvas.height = height
  const context = {
    clearRect: noop,
    save: noop,
    restore: noop,
    beginPath: noop,
    arc: noop,
    fill: noop
  }
  Object.defineProperty(canvas, 'getContext', { value: () => context })
  return canvas
}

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

test('cached transition projections match a fresh render across frames, scenes and aspect changes', () => {
  const project = readDotProject({
    playback: 'loop',
    scenes: [
      { pattern: 'sphere', density: 120, seconds: 2, duration: 1, gesture: 'none', glow: 0 },
      { pattern: 'wave', density: 120, seconds: 2, duration: 1, gesture: 'none', glow: 0 }
    ]
  })
  const cached = createDotRenderer(project)
  const frames: [number, number, number][] = [
    [200, 100, 1.5],
    [200, 100, 1.7],
    [100, 200, 1.7],
    [100, 200, 3.5],
    [200, 100, 3.5],
    [200, 100, 1.5]
  ]
  for (const [width, height, time] of frames) {
    const reused = cached(stubCanvas(width, height), time, undefined, true)
    const fresh = createDotRenderer(project)(stubCanvas(width, height), time, undefined, true)
    expect(reused.length).toBeGreaterThan(0)
    expect(reused).toEqual(fresh)
  }
})

test('hidden assembly frames clear the previous drawing and sampling leaves it untouched', () => {
  const canvas = stubCanvas(300, 200)
  const context = canvas.getContext('2d')
  if (!context) throw new Error('Missing canvas context')
  let clears = 0
  context.clearRect = () => {
    clears += 1
  }
  const render = createDotRenderer(readDotProject({ pattern: 'sphere', density: 80 }))
  const visible = render(canvas, 0, undefined, true)
  expect(visible.length).toBeGreaterThan(0)
  expect(render(canvas, 0, undefined, 'particles', 0, 0)).toEqual([])
  expect(clears).toBe(1)
  expect(render(canvas, 0, undefined, true, 0, 0.02)).toEqual([])
  expect(clears).toBe(2)
  expect(render(canvas, 0, undefined, true, 0, 1)).toEqual(visible)
})
