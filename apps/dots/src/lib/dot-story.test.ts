// @vitest-environment jsdom
import type { DotScrollFrame } from '@santi020k/lumen-dots'
import { afterEach, beforeEach, expect, test, vi } from 'vitest'
import { compactMotionRatio, mountStory, storyPixelRatio } from './dot-story.js'

const story = vi.hoisted(() => ({
  push: undefined as ((frame: DotScrollFrame) => void) | undefined,
  builds: 0
}))

vi.mock('@santi020k/lumen-dots', () => ({
  bindDotScroll: (_root: HTMLElement, update: (frame: DotScrollFrame) => void) => {
    story.push = update
    return () => {
      story.push = undefined
    }
  }
}))

vi.mock('./constellation', async importOriginal => {
  const actual = await importOriginal<typeof import('./constellation')>()
  return {
    ...actual,
    // A tiny dot and a larger one make it possible to inspect both paint paths.
    particleSteps: function* () {
      story.builds += 1
      yield* []
      return [0.5, 2].map(size => {
        const star = { x: 4, y: 8, size }
        return { u: 0, v: 0, z: 0, part: 0, star, stops: [star] }
      })
    }
  }
})

const cleanups: Array<() => void> = []

beforeEach(() => {
  story.builds = 0
  // Only the paint test advances the animation clock.
  vi.stubGlobal('requestAnimationFrame', () => 1)
  vi.stubGlobal('cancelAnimationFrame', () => undefined)
})

afterEach(() => {
  for (const cleanup of cleanups.splice(0)) cleanup()
  vi.unstubAllGlobals()
  document.body.replaceChildren()
})

test('keeps the sharpness of large screens and still frames', () => {
  for (const reduced of [false, true]) {
    expect(storyPixelRatio({ devicePixelRatio: 2, width: 1280, reduced })).toBeCloseTo(2200 / 1280)
    expect(storyPixelRatio({ devicePixelRatio: 1, width: 1280, reduced })).toBe(1)
    expect(storyPixelRatio({ devicePixelRatio: 3, width: 1000, reduced })).toBe(2)
  }
  expect(storyPixelRatio({ devicePixelRatio: 3, width: 390, reduced: true })).toBe(2)
  expect(storyPixelRatio({ devicePixelRatio: 2, width: 700, reduced: false })).toBe(2)
})

test('caps the animating phone canvas without sharpening low density screens', () => {
  expect(storyPixelRatio({ devicePixelRatio: 3, width: 390, reduced: false })).toBe(compactMotionRatio)
  expect(storyPixelRatio({ devicePixelRatio: 2, width: 699, reduced: false })).toBe(compactMotionRatio)
  expect(storyPixelRatio({ devicePixelRatio: 1.25, width: 390, reduced: false })).toBe(1.25)
  expect(storyPixelRatio({ devicePixelRatio: 0, width: 390, reduced: false })).toBe(1)
  expect(storyPixelRatio({ devicePixelRatio: Number.NaN, width: 390, reduced: true })).toBe(1)
})

const stage = ({ devicePixelRatio = 3, fontReady = true } = {}) => {
  Object.defineProperty(window, 'devicePixelRatio', { configurable: true, value: devicePixelRatio })
  let loadFonts: () => void = () => undefined
  const ready = new Promise<void>(resolve => {
    loadFonts = resolve
  })
  Object.defineProperty(document, 'fonts', { configurable: true, value: { check: () => fontReady, ready } })
  const root = document.createElement('div')
  root.innerHTML = `
    <canvas></canvas>
    <input />
    <a data-next href="#"></a>
    <a data-remix href="#"></a>
    <div class="writer" hidden></div>
    <div class="finish" hidden></div>
    <span data-number></span><span data-title></span><span data-hint></span>`
  const canvas = root.querySelector('canvas')
  if (!canvas) throw new Error('The stage canvas is missing.')
  const transforms: number[][] = []
  const context = {
    setTransform: (...values: number[]) => {
      transforms.push(values)
    },
    clearRect: () => undefined,
    fill: () => undefined
  }
  Object.defineProperty(canvas, 'getContext', { value: () => context })
  const sizes: string[] = []
  let width = 300
  let height = 150
  Object.defineProperties(canvas, {
    width: {
      get: () => width,
      set: (value: number) => {
        width = value
        sizes.push(`width ${value}`)
      }
    },
    height: {
      get: () => height,
      set: (value: number) => {
        height = value
        sizes.push(`height ${value}`)
      }
    }
  })
  document.body.append(root)
  cleanups.push(mountStory(root))
  const push = (change: Partial<DotScrollFrame> = {}) => {
    story.push?.({ intro: 1, progress: 0, reduced: false, width: 390, height: 800, ...change })
  }
  return { canvas, sizes, transforms, push, loadFonts }
}

test('only tiny dots in the moving phone title use equal-area rectangles', () => {
  const rect = vi.fn<(x: number, y: number, width: number, height: number) => void>()
  const arc = vi.fn()
  vi.stubGlobal(
    'Path2D',
    class {
      rect = rect
      arc = arc
      moveTo = vi.fn()
    }
  )
  let draw: FrameRequestCallback | undefined
  vi.stubGlobal('requestAnimationFrame', (callback: FrameRequestCallback) => {
    draw = callback
    return 1
  })
  const { push } = stage()
  push()
  draw?.(0)
  const side = 0.5 * 1.06 * 0.86 * Math.sqrt(Math.PI)
  expect(rect).toHaveBeenCalledWith(4 - side / 2, 8 - side / 2, side, side)
  expect(arc).toHaveBeenCalledTimes(1)
  push({ reduced: true })
  draw?.(16)
  push({ width: 1280 })
  draw?.(32)
  expect(rect).toHaveBeenCalledTimes(1)
  expect(arc).toHaveBeenCalledTimes(5)
})

test('fills the phone viewport at the capped ratio and keeps CSS pixel geometry', () => {
  const { canvas, transforms, push } = stage()
  push()
  expect([canvas.width, canvas.height]).toEqual([585, 1200])
  expect(transforms).toEqual([[1.5, 0, 0, 1.5, 292.5, 600]])
  expect(story.builds).toBe(1)
})

test('resizes the backing store only when its size changes', () => {
  const { sizes, transforms, push } = stage()
  push()
  push({ progress: 0.4 })
  push({ progress: 0.8, intro: 1 })
  expect(sizes).toEqual(['width 585', 'height 1200'])
  expect(transforms).toHaveLength(1)
  expect(story.builds).toBe(1)
  // A taller viewport reallocates only the changed dimension and rebuilds the field once.
  push({ progress: 0.8, height: 840 })
  expect(sizes).toEqual(['width 585', 'height 1200', 'height 1260'])
  expect(story.builds).toBe(2)
})

test('restores full sharpness under reduced motion without rebuilding the field', () => {
  const { canvas, transforms, push } = stage()
  push()
  push({ reduced: true })
  expect([canvas.width, canvas.height]).toEqual([780, 1600])
  expect(transforms.at(-1)).toEqual([2, 0, 0, 2, 390, 800])
  push({ reduced: false })
  expect([canvas.width, canvas.height]).toEqual([585, 1200])
  expect(story.builds).toBe(1)
})

test('leaves the backing store alone on large screens and when the font arrives', async () => {
  const { canvas, sizes, push, loadFonts } = stage({ devicePixelRatio: 2, fontReady: false })
  push({ width: 1280 })
  push({ width: 1280, reduced: true })
  expect([canvas.width, canvas.height]).toEqual([2200, 1375])
  expect(sizes).toEqual(['width 2200', 'height 1375'])
  loadFonts()
  await new Promise(resolve => {
    setTimeout(resolve, 0)
  })
  // The lettering field is rebuilt for the loaded font; the canvas keeps its allocation.
  expect(story.builds).toBe(2)
  expect(sizes).toEqual(['width 2200', 'height 1375'])
})
