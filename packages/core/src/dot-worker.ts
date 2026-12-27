import type { DotProject } from './dot-composition.js'
import type { FrameRequest } from './dot-render.worker.js'

// Bound both worker count and outstanding bitmaps. Busy scenes skip ahead to the next
// clock reading without building a queue of stale pointer positions.
let active = 0
const maxWorkers = 2
const minimumDots = 8000

export const canOffload = (project: DotProject, limit: number | undefined) => {
  const scenes = [...project.scenes, ...project.layers]
  // Keep DOM text measurement and the glow and bloom passes on the original canvas.
  return (
    scenes.every(
      scene =>
        (scene.pattern === 'ribbon' || scene.pattern === 'image') &&
        !scene.glow &&
        !scene.bloom &&
        !scene.keyframes.some(key => key.property === 'glow')
    ) && scenes.some(scene => Math.min(limit ?? scene.density, scene.density) >= minimumDots)
  )
}

export const startDotWorker = (
  project: DotProject,
  limit: number | undefined,
  present: (bitmap: ImageBitmap) => void
) => {
  if (
    !canOffload(project, limit) ||
    active >= maxWorkers ||
    typeof Worker === 'undefined' ||
    typeof OffscreenCanvas === 'undefined' ||
    typeof ImageBitmap === 'undefined' ||
    typeof OffscreenCanvas.prototype.transferToImageBitmap !== 'function'
  )
    return
  active++
  let stopped = false
  let worker: Worker | undefined
  let timer: number | undefined
  const stop = () => {
    if (stopped) return
    stopped = true
    active--
    window.clearTimeout(timer)
    worker?.terminate()
    worker = undefined
  }

  const start = async () => {
    const { source } = await import('./dot-worker-source.generated.js')
    if (stopped) return
    const url = URL.createObjectURL(new Blob([source], { type: 'text/javascript' }))
    try {
      worker = new Worker(url)
    } finally {
      URL.revokeObjectURL(url)
    }
    worker.onerror = event => {
      event.preventDefault()
      stop()
    }
    worker.onmessageerror = stop
    worker.onmessage = ({ data }: MessageEvent<ImageBitmap>) => {
      window.clearTimeout(timer)
      timer = undefined
      try {
        if (!stopped) present(data)
      } catch {
        stop()
      } finally {
        data.close()
      }
    }
    worker.postMessage({ project, limit })
  }
  void start().catch(stop)
  return {
    stop,
    draw: (frame: FrameRequest) => {
      if (!worker) return false
      if (timer !== undefined) return true
      try {
        worker.postMessage(frame)
        timer = window.setTimeout(stop, 2000)
        return true
      } catch {
        stop()
        return false
      }
    }
  }
}
