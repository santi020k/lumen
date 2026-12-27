// @vitest-environment jsdom
import { afterEach, expect, test, vi } from 'vitest'
import { readDotProject } from './dot-composition.js'
import { canOffload, startDotWorker } from './dot-worker.js'

const ribbon = { pattern: 'ribbon', density: 20000 }
const project = readDotProject(ribbon)
afterEach(() => {
  vi.unstubAllGlobals()
})

test('keeps small previews, lighting and text on the original canvas', () => {
  expect(canOffload(project, undefined)).toBe(true)
  expect(canOffload(project, 4000)).toBe(false)
  for (const scene of [
    { pattern: 'text' },
    { ...ribbon, glow: 1 },
    { ...ribbon, keyframes: [{ property: 'glow', value: 2, at: 1 }] }
  ]) {
    expect(canOffload(readDotProject({ scenes: [ribbon, scene] }), undefined)).toBe(false)
  }
})

test('limits active workers, drops queued frames and releases late images on cleanup', async () => {
  const sent = vi.fn()
  const terminate = vi.fn()
  const present = vi.fn()
  const close = vi.fn()
  let reply: (() => void) | undefined
  vi.stubGlobal(
    'OffscreenCanvas',
    // The worker gate reads the method from the prototype, so declare it as a method.
    class {
      transferToImageBitmap() {
        throw new Error('Only the worker should render bitmaps')
      }
    }
  )
  vi.stubGlobal('ImageBitmap', vi.fn())
  vi.stubGlobal(
    'URL',
    class extends URL {
      static override createObjectURL() {
        return 'blob:local'
      }
      static override revokeObjectURL = vi.fn()
    }
  )
  vi.stubGlobal(
    'Worker',
    class {
      postMessage = sent
      terminate = terminate
      onmessage?: (event: { data: { close: () => void } }) => void
      constructor() {
        reply = () => this.onmessage?.({ data: { close } })
      }
    }
  )
  const worker = startDotWorker(project, undefined, present)
  const second = startDotWorker(project, undefined, present)
  expect(second).toBeDefined()
  expect(startDotWorker(project, undefined, present)).toBeUndefined()
  second?.stop()
  try {
    await vi.waitFor(() => {
      expect(sent).toHaveBeenCalledTimes(1)
    })
    const frame = { width: 400, height: 300, time: 0, touch: undefined }
    expect(worker?.draw(frame)).toBe(true)
    expect(worker?.draw(frame)).toBe(true)
    expect(sent).toHaveBeenCalledTimes(2)
    reply?.()
    expect(present).toHaveBeenCalledTimes(1)
    worker?.draw(frame)
    expect(sent).toHaveBeenCalledTimes(3)
  } finally {
    worker?.stop()
  }
  reply?.()
  expect(close).toHaveBeenCalledTimes(2)
  expect(present).toHaveBeenCalledTimes(1)
  expect(terminate).toHaveBeenCalledTimes(1)
})
