import { motionParent } from './motion-scope.js'
import { isLumenWorkflowMotionReduced } from './motion-workflows.js'

/**
 * The canvas layer behind the dot components. A scene places dots; this module owns everything
 * they share: one canvas sized to its host, one animation loop per window, theme colors, and the
 * rules for when nothing should move. A layer only runs while it is on screen and its scene asks
 * for more frames. With reduced motion it draws a single settled frame for each change.
 */

/** Theme colors by custom property. `ui-dot-tone` is the tone the CSS fallback draws with, so one override recolors both. */
export type DotColor = 'accent' | 'brand' | 'danger' | 'ink-muted' | 'ink-soft' | 'line' | 'success' | 'ui-dot-tone'

/** `rest` stops the loop, `drift` runs at about 30 frames a second, and `move` runs at full rate. */
type DotPace = 'drift' | 'move' | 'rest'

export interface DotFrame {
  color: (name: DotColor) => string
  context: CanvasRenderingContext2D
  /** Seconds since the previous frame, capped so a background tab doesn't jump. 0 when still. */
  elapsed: number
  height: number
  /** Draw the finished state for the current input instead of animating toward it. */
  still: boolean
  /** Seconds on the shared clock. */
  time: number
  width: number
}

export interface DotScene {
  draw: (frame: DotFrame, dots: DotBatch) => DotPace
  /** Places the dots for a new size. */
  layout: (width: number, height: number) => void
  /** Runs instead of `draw` while the layer is off screen, where a change has nothing to animate. */
  leave?: () => void
}

export interface DotLayerOptions {
  /** Room around the host for loose dots, as a share of its larger side. */
  bleed?: number
}

export interface DotLayer {
  destroy: () => void
  /** Places the dots again, for example after the content changed. */
  refresh: () => void
  /** Draws the next frame after an input changed. */
  wake: () => void
}

const fullTurn = Math.PI * 2
const alphaSteps = 20
const driftInterval = 32
const maxPixels = 6_000_000
/** Every still frame shows the same moment, so repainting one never makes it jump. */
const stillTime = 6

export const clampDot = (value: number, min = 0, max = 1): number => Math.min(max, Math.max(min, value))

/** Smooth 0–1 ramp between two edges. */
export const rampDot = (from: number, to: number, value: number): number => {
  const position = clampDot((value - from) / (to - from))

  return position * position * (3 - 2 * position)
}

/** Slow start, slow end. */
export const easeDot = (value: number): number => (value < 0.5 ? 4 * value ** 3 : 1 - (2 - 2 * value) ** 3 / 2)

/** 1 at zero, falling to nothing on both sides. */
export const peakDot = (value: number): number => Math.exp(-(value * value))

/** Moves a value toward its target; a still frame lands on it at once. */
export const followDot = (value: number, target: number, frame: Pick<DotFrame, 'elapsed' | 'still'>, rate: number) =>
  frame.still || Math.abs(target - value) < 0.001
    ? target
    : value + (target - value) * (1 - Math.exp(-frame.elapsed * rate))

/** A repeatable random sequence, so a component looks the same after every resize. */
export const createDotRandom = (seed: number): (() => number) => {
  let state = seed

  return () => {
    state = Math.trunc(state + 0x6d2b79f5)

    let mixed = Math.imul(state ^ (state >>> 15), 1 | state)

    mixed ^= mixed + Math.imul(mixed ^ (mixed >>> 7), 61 | mixed)

    return ((mixed ^ (mixed >>> 14)) >>> 0) / 4_294_967_296
  }
}

/** Collects dots by color and opacity, so thousands of them take a handful of fills. */
class DotBatch {
  readonly #paths = new Map<string, (Path2D | undefined)[]>()

  add(color: string, alpha: number, x: number, y: number, radius: number, flatness = 1, angle = 0): void {
    const step = Math.round(clampDot(alpha) * alphaSteps)

    if (radius < 0.15 || step === 0) return

    let steps = this.#paths.get(color)

    if (!steps) {
      steps = []

      this.#paths.set(color, steps)
    }

    let path = steps[step]

    if (!path) {
      path = new Path2D()

      steps[step] = path
    }

    path.moveTo(x + radius * Math.cos(angle), y + radius * Math.sin(angle))

    if (flatness === 1) path.arc(x, y, radius, angle, angle + fullTurn)
    else path.ellipse(x, y, radius, radius * flatness, angle, 0, fullTurn)
  }

  paint(context: CanvasRenderingContext2D, opacity = 1): void {
    for (const [color, steps] of this.#paths) {
      context.fillStyle = color

      for (const [step, path] of steps.entries()) {
        if (!path) continue

        context.globalAlpha = (step / alphaSteps) * opacity

        context.fill(path)
      }
    }

    context.globalAlpha = 1

    this.#paths.clear()
  }
}

/** Marks a root for its CSS, without a style recalculation on every frame. */
export const markDots = (root: HTMLElement, state: 'live' | 'settled'): void => {
  if (root.dataset.dots !== state) root.dataset.dots = state
}

interface RunningLayer {
  frame: (now: number) => boolean
}

interface DotClock {
  add: (layer: RunningLayer) => void
  remove: (layer: RunningLayer) => void
}

const clocks = new WeakMap<Window, DotClock>()

/** One loop per window, however many layers are on the page. */
const dotClock = (view: Window): DotClock => {
  const existing = clocks.get(view)

  if (existing) return existing

  const layers = new Set<RunningLayer>()
  let isScheduled = false

  const schedule = (): void => {
    if (isScheduled || layers.size === 0) return

    isScheduled = true

    view.requestAnimationFrame(tick)
  }

  const tick = (now: number): void => {
    isScheduled = false

    for (const layer of layers) if (!layer.frame(now)) layers.delete(layer)

    schedule()
  }

  const clock: DotClock = {
    add: layer => {
      layers.add(layer)

      schedule()
    },
    remove: layer => {
      layers.delete(layer)
    }
  }

  clocks.set(view, clock)

  return clock
}

/** Attributes that change the theme or the motion of everything below them. */
const scopeAttributes = [
  'class',
  'data-lumen-palette',
  'data-lumen-preset',
  'data-lumen-scheme',
  'data-theme',
  'data-ui-motion',
  'style'
]

const observeScope = (host: HTMLElement, onChange: () => void): (() => void) => {
  const observer = new MutationObserver(onChange)
  const view = host.ownerDocument.defaultView
  const queries =
    typeof view?.matchMedia === 'function'
      ? ['(prefers-reduced-motion: reduce)', '(prefers-color-scheme: dark)'].map(query => view.matchMedia(query))
      : []

  for (let element: Element | null = host; element; element = motionParent(element)) {
    const isRoot = element === host.ownerDocument.documentElement

    if (isRoot || scopeAttributes.some(name => name.startsWith('data-') && element?.hasAttribute(name)))
      observer.observe(element, { attributeFilter: scopeAttributes, attributes: true })
  }

  for (const query of queries) query.addEventListener?.('change', onChange)

  return () => {
    observer.disconnect()

    for (const query of queries) query.removeEventListener?.('change', onChange)
  }
}

const readColors = (host: HTMLElement): ((name: DotColor) => string) => {
  const style = host.ownerDocument.defaultView?.getComputedStyle(host)
  const colors = new Map<DotColor, string>()

  return name => {
    let color = colors.get(name)

    if (!color) {
      const channels = style?.getPropertyValue(`--${name}`).trim()

      color = channels ? `hsl(${channels})` : style?.color || '#808080'

      colors.set(name, color)
    }

    return color
  }
}

interface LayerBox {
  bottom: number
  height: number
  left: number
  right: number
  top: number
  width: number
}

/** The canvas may reach past its host, but never past the page's sides, where it would add a scrollbar. */
const measureLayer = (host: HTMLElement, bleed: number): LayerBox => {
  const width = host.clientWidth
  const height = host.clientHeight
  const reach = Math.round(Math.max(width, height) * bleed)

  if (reach === 0) return { bottom: 0, height, left: 0, right: 0, top: 0, width }

  const bounds = host.getBoundingClientRect()
  const pageWidth = host.ownerDocument.documentElement.clientWidth

  return {
    bottom: reach,
    height,
    left: Math.floor(clampDot(bounds.left, 0, reach)),
    right: Math.floor(clampDot(pageWidth - bounds.right, 0, reach)),
    top: reach,
    width
  }
}

/**
 * Adds a canvas to the host and runs a scene in it. Returns `undefined` where canvas or the
 * observers are unavailable, which leaves the CSS fallback in place.
 */
export const createDotLayer = (
  host: HTMLElement,
  scene: DotScene,
  { bleed = 0 }: DotLayerOptions = {}
): DotLayer | undefined => {
  const view = host.ownerDocument.defaultView

  if (!view || typeof ResizeObserver !== 'function' || typeof IntersectionObserver !== 'function') return undefined

  const canvas = host.ownerDocument.createElement('canvas')
  const context = canvas.getContext('2d')

  if (!context || typeof Path2D !== 'function') return undefined

  const clock = dotClock(view)
  const dots = new DotBatch()
  let box: LayerBox = { bottom: 0, height: 0, left: 0, right: 0, top: 0, width: 0 }
  let color = readColors(host)
  let last = 0
  let ratio = 1
  let still = isLumenWorkflowMotionReduced(host)
  let visible = false

  const paint = (now: number): DotPace => {
    const elapsed = still || last === 0 ? 0 : Math.min(0.05, (now - last) / 1000)

    last = now

    context.setTransform(1, 0, 0, 1, 0, 0)

    context.clearRect(0, 0, canvas.width, canvas.height)

    context.setTransform(ratio, 0, 0, ratio, box.left * ratio, box.top * ratio)

    const frame: DotFrame = {
      color,
      context,
      elapsed,
      height: box.height,
      still,
      time: still ? stillTime : now / 1000,
      width: box.width
    }
    const pace = scene.draw(frame, dots)

    dots.paint(context)

    return pace
  }

  const running: RunningLayer = {
    frame: now => {
      if (!visible || !host.isConnected) return false

      if (pace === 'drift' && now - last < driftInterval) return true

      pace = paint(now)

      return pace !== 'rest' && !still
    }
  }

  let pace: DotPace = 'rest'

  const wake = (): void => {
    if (!visible) {
      scene.leave?.()

      return
    }

    if (box.width === 0 || box.height === 0) return

    if (still) {
      paint(view.performance.now())

      return
    }

    // A layer that rested has no previous frame to measure from.
    if (pace === 'rest') last = 0

    pace = 'move'

    clock.add(running)
  }

  const measure = (): void => {
    const next = measureLayer(host, bleed)

    box = next

    if (next.width === 0 || next.height === 0) return

    const width = next.width + next.left + next.right
    const height = next.height + next.top + next.bottom

    ratio = Math.min(view.devicePixelRatio || 1, 2, Math.sqrt(maxPixels / (width * height)))

    canvas.width = Math.round(width * ratio)

    canvas.height = Math.round(height * ratio)

    canvas.style.cssText = `inset:${-next.top}px auto auto ${-next.left}px;width:${width}px;height:${height}px`

    scene.layout(next.width, next.height)
  }

  const refresh = (): void => {
    measure()

    wake()
  }

  canvas.className = 'ui-dots__canvas'

  canvas.setAttribute('aria-hidden', 'true')

  host.append(canvas)

  const resize = new ResizeObserver(() => {
    if (host.clientWidth !== box.width || host.clientHeight !== box.height) refresh()
  })

  const intersection = new IntersectionObserver(
    entries => {
      visible = entries.at(-1)?.isIntersecting ?? false

      wake()
    },
    { rootMargin: '64px' }
  )

  const stopScope = observeScope(host, () => {
    color = readColors(host)

    still = isLumenWorkflowMotionReduced(host)

    wake()
  })

  measure()

  resize.observe(host)

  intersection.observe(host)

  return {
    destroy: () => {
      clock.remove(running)

      resize.disconnect()

      intersection.disconnect()

      stopScope()

      canvas.remove()
    },
    refresh,
    wake
  }
}
