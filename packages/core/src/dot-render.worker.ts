import type { DotProject } from './dot-composition.js'
import { createCanvasRenderer } from './dot-renderer.js'

export interface FrameRequest {
  width: number
  height: number
  time: number
  touch: { x: number; y: number; age: number } | undefined
}

interface Start {
  project: DotProject
  limit: number | undefined
}
let render: ReturnType<typeof createCanvasRenderer> | undefined
let canvas: OffscreenCanvas | undefined
addEventListener('message', ({ data }: MessageEvent<Start | FrameRequest>) => {
  if ('project' in data) {
    render = createCanvasRenderer(data.project, data.limit)
    return
  }
  if (!render) throw new Error('Missing dot project')
  canvas ??= new OffscreenCanvas(data.width, data.height)
  if (canvas.width !== data.width) canvas.width = data.width
  if (canvas.height !== data.height) canvas.height = data.height
  render(canvas, data.time, data.touch)
  const bitmap = canvas.transferToImageBitmap()
  postMessage(bitmap, { transfer: [bitmap] })
})
