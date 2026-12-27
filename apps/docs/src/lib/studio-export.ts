import { createDotRenderer, type DotInk, type DotProject, dotProjectDuration } from '@santi020k/lumen-core/dot-studio'
import { textAttribute } from './studio-code.js'
import { studioGif } from './studio-gif.js'

const save = (data: Blob, name: string) => {
  const link = document.createElement('a')
  link.download = `lumen-${name}`
  link.href = URL.createObjectURL(data)
  link.click()
  setTimeout(() => {
    URL.revokeObjectURL(link.href)
  }, 10000)
}
const midnight = '#0b0d1c'
const background = (ctx: CanvasRenderingContext2D) => {
  ctx.save()
  ctx.globalCompositeOperation = 'destination-over'
  ctx.fillStyle = midnight
  ctx.fillRect(0, 0, ctx.canvas.width, ctx.canvas.height)
  ctx.restore()
}
const mark = (ink: DotInk) => {
  const x = ink.x.toFixed(1),
    y = ink.y.toFixed(1),
    r = ink.radius.toFixed(2)
  const attrs = `fill="${ink.paint}" opacity="${ink.alpha.toFixed(2)}"`
  if (ink.shape === 'circle') return `<circle cx="${x}" cy="${y}" r="${r}" ${attrs}/>`
  const paths = {
    square: 'M-1-1H1V1H-1Z',
    diamond: 'M0-1.3L1 0 0 1.3-1 0Z',
    star: 'M0-1.35L.33-.45 1.29-.42 .53.17 .79 1.09 0 .56-.79 1.09-.53.17-1.29-.42-.33-.45Z',
    cross: 'M-.33-1H.33V-.33H1V.33H.33V1H-.33V.33H-1V-.33H-.33Z',
    ring: 'M1 0A1 1 0 1 0-1 0A1 1 0 1 0 1 0M.56 0A.56.56 0 1 0-.56 0A.56.56 0 1 0 .56 0'
  }
  return `<path d="${paths[ink.shape]}" fill-rule="evenodd" transform="translate(${x} ${y}) scale(${r})" ${attrs}/>`
}
const glyph = (ink: DotInk) => {
  const dot = mark(ink)
  const stroke = ink.network
  if (!stroke) return dot
  const path = stroke.segments
    .map(([x, y, u, v]) => `M${x.toFixed(1)} ${y.toFixed(1)}L${u.toFixed(1)} ${v.toFixed(1)}`)
    .join('')
  return `${dot}<path d="${path}" fill="none" stroke="${stroke.paint}" stroke-width="${stroke.width}" opacity="${stroke.alpha}"/>`
}
const html = (script: string, project: DotProject, transparent: boolean) =>
  `<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Lumen artwork</title><style>body{margin:0;background:${transparent ? 'transparent' : midnight}}main,canvas{display:block;width:100vw;height:100dvh}</style><main data-slot="dot-sequence" data-config="${textAttribute(JSON.stringify(project))}"></main><script>${script.replaceAll('</script', '<\\/script')}\n globalThis.lumenDioxusDots.effect(document.querySelector("main"));</script></html>`
const video = async (
  canvas: HTMLCanvasElement,
  paint: (time: number) => void,
  seconds: number,
  signal: AbortSignal
) => {
  if (!window.MediaRecorder || !canvas.captureStream) throw new Error('Video recording is unavailable in this browser.')
  const stream = canvas.captureStream(24)
  const recorder = new MediaRecorder(stream)
  const chunks: Blob[] = []
  try {
    const blob = await new Promise<Blob>((resolve, reject) => {
      recorder.ondataavailable = event => {
        chunks.push(event.data)
      }
      recorder.onerror = () => {
        reject(new Error('Recording failed. Try a smaller canvas.'))
      }
      recorder.onstop = () => {
        resolve(new Blob(chunks, { type: recorder.mimeType }))
      }
      recorder.start()
      const start = performance.now()
      const tick = () => {
        const elapsed = (performance.now() - start) / 1000
        if (recorder.state === 'inactive') return
        if (signal.aborted || elapsed >= seconds) {
          recorder.stop()
          return
        }
        paint(elapsed)
        window.setTimeout(tick, 40)
      }
      tick()
    })
    if (!signal.aborted) save(blob, blob.type.startsWith('video/mp4') ? 'animation.mp4' : 'animation.webm')
  } finally {
    for (const track of stream.getTracks()) track.stop()
  }
}
export const downloadArt = async (
  project: DotProject,
  selected: number,
  format: string,
  size: string,
  transparent: boolean,
  signal: AbortSignal
) => {
  if (format === 'HTML') {
    const runtime = await import('../../../../packages/dioxus/assets/lumen-dots.generated.js?raw')
    save(new Blob([html(runtime.default, project, transparent)], { type: 'text/html' }), 'interactive.html')
    return
  }
  const [width = 1200, height = 630] = (format === 'Social' ? '1200×630' : size).split('×').map(Number)
  const canvas = document.createElement('canvas')
  const ctx = canvas.getContext('2d', { willReadFrequently: format === 'GIF' })
  if (!ctx) throw new Error('Canvas is unavailable.')
  const small = format === 'GIF' || format === 'Animated SVG'
  const ratio = small ? Math.min(1, 480 / Math.max(width, height)) : 1
  canvas.width = Math.round(width * ratio)
  canvas.height = Math.round(height * ratio)
  const animated = small || format === 'Video'
  const art = project.scenes[selected]
  const draw = createDotRenderer(
    !animated && art ? { ...project, scenes: [art] } : project,
    format === 'Animated SVG' ? 550 : 4000
  )
  const paint = (time: number) => {
    const points = draw(canvas, time, undefined, format.endsWith('SVG'))
    if (!transparent || format === 'Social' || format === 'GIF' || format === 'Video') background(ctx)
    return points
  }
  const length = dotProjectDuration(project) * (project.playback === 'ping-pong' ? 2 : 1)
  if (format === 'Video') {
    await video(canvas, paint, Math.min(length, 30), signal)
    return
  }
  if (!animated && !format.endsWith('SVG')) {
    paint(0)
    const blob = await new Promise<Blob | null>(resolve => {
      canvas.toBlob(resolve)
    })
    if (blob) save(blob, format === 'Social' ? 'social.png' : 'scene.png')
    else throw new Error('Cannot export PNG.')
    return
  }
  const seconds = Math.min(8, length)
  const frames = animated ? Math.ceil(seconds * 10) : 1
  const gif = format === 'GIF' ? studioGif(canvas.width, canvas.height) : undefined
  const groups: string[] = []
  for (let i = 0; i < frames; i++) {
    if (signal.aborted) return
    const art = paint((i * seconds) / frames)
    if (gif) gif.frame(ctx.getImageData(0, 0, canvas.width, canvas.height).data, 10)
    else {
      const timing = animated
        ? `<animate attributeName="visibility" values="visible;hidden" keyTimes="0;${1 / frames}" calcMode="discrete" dur="${seconds}s" begin="${(i * seconds) / frames}s" repeatCount="indefinite"/>`
        : ''
      groups.push(`<g visibility="${animated ? 'hidden' : 'visible'}">${timing}${art.map(glyph).join('')}</g>`)
    }
    if (i % 5 === 0)
      await new Promise<void>(resolve => {
        setTimeout(resolve, 0)
      })
  }
  if (gif) {
    save(gif.finish(), 'animation.gif')
    return
  }
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${canvas.width} ${canvas.height}">${transparent ? '' : `<rect width="100%" height="100%" fill="${midnight}"/>`}${groups.join('')}</svg>`
  save(new Blob([svg], { type: 'image/svg+xml' }), animated ? 'animation.svg' : 'scene.svg')
}
