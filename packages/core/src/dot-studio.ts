import { type DotCompositionInput, dotProjectDuration, readDotProject } from './dot-composition.js'
import { clampDot } from './dot-model.js'
import { createDotRenderer } from './dot-renderer.js'
import { watchDotTap } from './dot-tap.js'
import { isLumenWorkflowMotionReduced } from './motion-workflows.js'

export * from './dot-composition.js'
export { createDotRenderer, type DotInk } from './dot-renderer.js'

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
  if (raw.length <= 350000) {
    try {
      const value: unknown = JSON.parse(raw)
      if (value && typeof value === 'object') return readDotProject({ ...defaults[slot], ...value })
    } catch {
      return readDotProject(fallback)
    }
  }
  return readDotProject(fallback)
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
  let render = createDotRenderer(project)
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
  const tick = (now: number) => {
    frame = 0
    if (!visible || signal.aborted || document.hidden) return
    const motionReduced = isLumenWorkflowMotionReduced(root)
    const still = motionReduced || paused()
    const position = Number(root.dataset.position)
    const manual = Number.isFinite(position)
    const elapsed = previous ? Math.min(0.1, (now - previous) / 1000) : 0
    if (!still && !manual && !rest && elapsed > 0 && elapsed < 0.03) {
      frame = requestAnimationFrame(tick)
      return
    }
    previous = now
    if (manual) {
      const progress = clampDot(position)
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
    render(
      canvas,
      motionReduced && !manual ? 0 : clock,
      still ? undefined : touch,
      false,
      manual ? clampDot(position) : undefined
    )
    root.dataset.dots = 'live'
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
      !scene.gravity
    rest =
      still ||
      manual ||
      (finished && (!touch || touch.age < 0)) ||
      Boolean(fixed && (!touch || touch.age < 0) && project.scenes.length === 1 && !project.layers.length)
    if (!rest) frame = requestAnimationFrame(tick)
  }
  const wake = () => {
    if (!frame && visible && !signal.aborted && !document.hidden) {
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
    canvas.width = Math.round(root.clientWidth * ratio)
    canvas.height = Math.round(root.clientHeight * ratio)
    wake()
  })
  const visibility = new IntersectionObserver(entries => {
    visible = entries.at(-1)?.isIntersecting ?? false
    if (visible) wake()
    else {
      cancelAnimationFrame(frame)
      frame = 0
    }
  })
  const observer = new MutationObserver(records => {
    if (records.some(record => record.attributeName === 'data-config')) {
      project = settings(root)
      duration = dotProjectDuration(project)
      touch = undefined
      previous = 0
      if (signature) path = project.scenes[0]?.pixels ?? ''
      render = createDotRenderer(project)
      clock = 0
    }
    wake()
  })
  observer.observe(root, { attributeFilter: ['data-config', 'data-paused', 'data-position', 'data-ui-motion'] })
  for (let node = root.parentElement; node; node = node.parentElement)
    observer.observe(node, { attributeFilter: ['data-ui-motion'] })
  resize.observe(root)
  visibility.observe(root)
  media.addEventListener('change', wake, { signal })
  document.addEventListener('visibilitychange', wake, { signal })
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
    abort.abort()
    stop()
    cancelAnimationFrame(frame)
    observer.disconnect()
    resize.disconnect()
    visibility.disconnect()
    canvas.remove()
    delete root.dataset.dots
  }
}
