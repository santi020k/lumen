import { type DotCompositionInput, dotProjectDuration, readDotProject } from './dot-composition.js'
import { clampDot } from './dot-model.js'
import { maxDotConfigLength, maxPictureDots } from './dot-picture.js'
import { createDotRenderer, type DotInk } from './dot-renderer.js'
import { watchDotTap } from './dot-tap.js'
import { canOffload, startDotWorker } from './dot-worker.js'
import { isLumenWorkflowMotionReduced } from './motion-workflows.js'

export * from './dot-composition.js'
export { encodePicture, maxPictureDots, type PictureSample, pictureCount } from './dot-picture.js'
export { createDotRenderer, type DotInk } from './dot-renderer.js'
export { dotImageSide, sampleDotImage } from './dot-sampling.js'
export { bindDotScroll, type DotScrollFrame } from './dot-scroll.js'
export { createDotTracks } from './dot-tracks.js'

const defaults: Record<string, DotCompositionInput> = {
  'dot-geometry': { pattern: 'torus' },
  'dot-audio': { pattern: 'audio' },
  'dot-physics': { pattern: 'sphere', gesture: 'repel', turbulence: 0.45 },
  'dot-gradient': { pattern: 'aurora' },
  'dot-illustration': { pattern: 'dashboard' },
  'dot-signature': { pattern: 'signature' },
  'dot-scene': { pattern: 'spectrum' }
}
export const dotSequenceExample = {
  scenes: ['text', 'heart', 'globe', 'galaxy', 'layers'].map(pattern => ({ pattern }))
}
const settings = (root: HTMLElement) => {
  const slot = root.dataset.slot ?? ''
  const fallback = slot === 'dot-sequence' ? dotSequenceExample : defaults[slot]
  const raw = root.dataset.config
  if (!raw) return readDotProject(fallback)
  if (raw.length <= maxDotConfigLength) {
    try {
      const value: unknown = JSON.parse(raw)
      if (value && typeof value === 'object') return readDotProject({ ...defaults[slot], ...value })
    } catch {
      return readDotProject(fallback)
    }
  }
  return readDotProject(fallback)
}
interface MountedScene {
  read: () => { width: number; height: number; particles: DotInk[] }
  prime: () => void
}
const snapshots = new WeakMap<HTMLElement, MountedScene>()

/** Read the mounted scene's fully assembled dots at its current clock without repainting the canvas. */
export const readDotFrame = (root: HTMLElement) => snapshots.get(root)?.read()

/** Paint the first frame of an offscreen scene once, without starting its animation clock. */
export const primeDotFrame = (root: HTMLElement) => snapshots.get(root)?.prime()

// A preview can reduce drawing cost without rewriting the saved project or its keyframes.
const previewLimit = (root: HTMLElement) => {
  const limit = Number(root.dataset.dotLimit)
  return Number.isInteger(limit) && limit >= 80 && limit <= maxPictureDots ? limit : undefined
}

export const bindDotComposition = (root: HTMLElement) => {
  if (typeof ResizeObserver === 'undefined' || typeof IntersectionObserver === 'undefined') return () => undefined
  const abort = new AbortController()
  const { signal } = abort
  const canvas = document.createElement('canvas')
  canvas.setAttribute('aria-hidden', 'true')
  root.prepend(canvas)
  const media = window.matchMedia('(prefers-reduced-motion: reduce)')
  const signature = root.dataset.slot === 'dot-signature'
  let project = settings(root)
  let duration = dotProjectDuration(project)
  let render = createDotRenderer(project, previewLimit(root))
  let visible = false,
    clock = 0,
    frame = 0,
    previous = 0,
    rest = false
  let touch: { x: number; y: number; age: number } | undefined
  let pen: number | undefined
  let path = project.scenes[0]?.pixels ?? ''
  const paused = () => root.hasAttribute('data-paused') && root.dataset.paused !== 'false'
  const reduced = () => isLumenWorkflowMotionReduced(root) || paused()
  const seek = () => {
    const position = Number(root.dataset.position)
    return Number.isFinite(position) ? clampDot(position) : undefined
  }
  // Reduced motion shows the first frame unless a position is set; a pause holds the current clock.
  const moment = (head: number | undefined) => (head === undefined && isLumenWorkflowMotionReduced(root) ? 0 : clock)
  let background: ReturnType<typeof startDotWorker>
  let eligible = canOffload(project, previewLimit(root))
  const stopWorker = () => {
    background?.stop()
    background = undefined
  }
  const present = (bitmap: ImageBitmap) => {
    if (!visible || document.hidden || reduced() || seek() !== undefined || root.hasAttribute('data-dot-suspended'))
      return
    const context = canvas.getContext('2d')
    if (!context) return
    context.save()
    try {
      context.globalCompositeOperation = 'copy'
      context.drawImage(bitmap, 0, 0)
    } finally {
      context.restore()
    }
  }
  const paint = (still: boolean, head: number | undefined, animate = false) => {
    const assembly = Number(root.dataset.assembly)
    // First paint and synchronous handoffs always use the original canvas.
    if (animate && eligible && (!Number.isFinite(assembly) || assembly >= 1) && canvas.width && canvas.height) {
      background ??= startDotWorker(project, previewLimit(root), present)
      if (
        root.dataset.dots === 'live' &&
        background?.draw({ width: canvas.width, height: canvas.height, time: clock, touch })
      )
        return
    } else stopWorker()
    render(
      canvas,
      moment(head),
      still ? undefined : touch,
      false,
      head,
      Number.isFinite(assembly) && !isLumenWorkflowMotionReduced(root) ? clampDot(assembly) : 1
    )
    root.dataset.dots = 'live'
  }
  snapshots.set(root, {
    prime: () => {
      if (visible || document.hidden || root.hasAttribute('data-dot-suspended') || root.dataset.dots === 'live') return
      if (canvas.width && canvas.height) paint(reduced(), seek())
    },
    read: () => {
      const head = seek()
      return {
        width: canvas.width,
        height: canvas.height,
        particles: render(canvas, moment(head), reduced() ? undefined : touch, 'particles', head)
      }
    }
  })
  const tick = (now: number) => {
    frame = 0
    if (!visible || signal.aborted || document.hidden || root.hasAttribute('data-dot-suspended')) return
    const still = reduced()
    const position = seek()
    const manual = position !== undefined
    const elapsed = previous ? Math.min(0.1, (now - previous) / 1000) : 0
    if (!still && !manual && !rest && elapsed > 0 && elapsed < 0.03) {
      frame = requestAnimationFrame(tick)
      return
    }
    previous = now
    if (position !== undefined) {
      const progress = position
      const backwards = project.playback === 'ping-pong' && clock % (2 * duration) > duration
      if (project.playback === 'reverse') clock = duration * (1 - progress)
      else clock = duration * (backwards ? 2 - progress : progress)
    } else if (!still) clock += elapsed
    const finished = project.playback === 'once' && clock >= duration
    if (finished) clock = duration
    if (still || manual) touch = undefined
    if (touch && touch.age >= 0) {
      touch.age += elapsed
      if (touch.age > 1.8) touch = undefined
    }
    const scene = project.scenes[0]
    const fixed =
      scene &&
      [
        'text',
        'image',
        'icon',
        'svg',
        'draw',
        'dashboard',
        'book',
        'palette',
        'phone',
        'code',
        'layers',
        'magnet'
      ].includes(scene.pattern) &&
      !scene.keyframes.length &&
      !scene.turbulence &&
      !scene.flow &&
      !scene.gravity
    rest =
      still ||
      manual ||
      (finished && (!touch || touch.age < 0)) ||
      Boolean(fixed && (!touch || touch.age < 0) && project.scenes.length === 1 && !project.layers.length)
    paint(still, position, !rest)
    if (!rest) frame = requestAnimationFrame(tick)
  }
  const wake = () => {
    if (!frame && visible && !signal.aborted && !document.hidden && !root.hasAttribute('data-dot-suspended')) {
      previous = 0
      frame = requestAnimationFrame(tick)
    }
  }
  const resize = new ResizeObserver(() => {
    const ratio = Math.min(
      devicePixelRatio || 1,
      2,
      Math.sqrt(2000000 / Math.max(1, root.clientWidth * root.clientHeight))
    )
    const width = Math.round(root.clientWidth * ratio)
    const height = Math.round(root.clientHeight * ratio)
    if (width === canvas.width && height === canvas.height) return
    stopWorker()
    canvas.width = width
    canvas.height = height
    // Resizing clears the backing store, even when a scroll transition has suspended the scene.
    delete root.dataset.dots
    wake()
  })
  const visibility = new IntersectionObserver(entries => {
    visible = entries.at(-1)?.isIntersecting ?? false
    if (visible) wake()
    else {
      stopWorker()
      cancelAnimationFrame(frame)
      frame = 0
    }
  })
  const observer = new MutationObserver(records => {
    stopWorker()
    if (records.some(record => record.attributeName === 'data-config')) {
      project = settings(root)
      duration = dotProjectDuration(project)
      touch = undefined
      previous = 0
      if (signature) path = project.scenes[0]?.pixels ?? ''
      render = createDotRenderer(project, previewLimit(root))
      delete root.dataset.dots
      clock = 0
    } else if (records.some(record => record.attributeName === 'data-dot-limit')) {
      render = createDotRenderer(project, previewLimit(root))
      delete root.dataset.dots
    }
    eligible = canOffload(project, previewLimit(root))
    wake()
  })
  observer.observe(root, {
    attributeFilter: [
      'data-config',
      'data-paused',
      'data-position',
      'data-assembly',
      'data-ui-motion',
      'data-dot-suspended',
      'data-dot-limit'
    ]
  })
  for (let node = root.parentElement; node; node = node.parentElement)
    observer.observe(node, { attributeFilter: ['data-ui-motion'] })
  resize.observe(root)
  visibility.observe(root)
  media.addEventListener('change', wake, { signal })
  document.addEventListener(
    'visibilitychange',
    () => {
      if (document.hidden) stopWorker()
      else wake()
    },
    { signal }
  )
  const point = (event: PointerEvent) => {
    const bounds = canvas.getBoundingClientRect()
    return {
      x: clampDot((event.clientX - bounds.left) / Math.max(1, bounds.width)),
      y: clampDot((event.clientY - bounds.top) / Math.max(1, bounds.height))
    }
  }
  const area = root.closest<HTMLElement>('[data-dot-playground]') ?? root
  const stop = watchDotTap(area, event => {
    if (reduced() || signature) return
    touch = { ...point(event), age: 0 }
    wake()
  })
  const write = (event: PointerEvent) => {
    if (path.length >= 24000) return
    const { x, y } = point(event)
    const byte = (v: number) =>
      Math.round(v * 255)
        .toString(16)
        .padStart(2, '0')
    path += `${byte(x)}${byte(y)}ffffff`
    root.dataset.config = JSON.stringify({ ...project.scenes[0], pattern: 'signature', pixels: path })
  }
  root.addEventListener(
    'pointerdown',
    event => {
      if (!signature || !event.isPrimary) return
      pen = event.pointerId
      root.setPointerCapture(pen)
      write(event)
    },
    { signal }
  )
  area.addEventListener(
    'pointermove',
    event => {
      if (pen === event.pointerId) {
        write(event)
        return
      }
      if (event.pointerType === 'touch' || reduced() || signature) return
      touch = { ...point(event), age: 0 }
      const gesture = project.scenes[0]?.gesture
      if (gesture !== 'ripple' && gesture !== 'explode') touch.age = -1
      wake()
    },
    { signal, passive: true }
  )
  area.addEventListener(
    'pointerleave',
    () => {
      if (touch) {
        touch.age = 0
        wake()
      }
    },
    { signal }
  )
  root.addEventListener(
    'lostpointercapture',
    event => {
      if (!signature || pen === undefined || event.pointerId !== pen) return
      pen = undefined
      root.dispatchEvent(new CustomEvent('ui:signature-change', { bubbles: true, detail: { pixels: path } }))
    },
    { signal }
  )
  root.addEventListener(
    'keydown',
    event => {
      if (!signature) return
      if (event.key === 'Delete' || event.key === 'Backspace') {
        event.preventDefault()
        path = ''
        root.dataset.config = JSON.stringify({ ...project.scenes[0], pixels: '', text: '' })
        root.dispatchEvent(new CustomEvent('ui:signature-change', { bubbles: true, detail: { pixels: path } }))
      }
    },
    { signal }
  )
  return () => {
    stopWorker()
    abort.abort()
    stop()
    cancelAnimationFrame(frame)
    observer.disconnect()
    resize.disconnect()
    visibility.disconnect()
    snapshots.delete(root)
    canvas.remove()
    delete root.dataset.dots
  }
}
