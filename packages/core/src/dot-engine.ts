import { DotDetail, dotClock, type RunningLayer } from './dot-clock.js'
import { clampDot, dotFieldMotion, stillDotTime } from './dot-model.js'
import { watchDotTap } from './dot-tap.js'
import { motionParent } from './motion-scope.js'
import { isLumenWorkflowMotionReduced } from './motion-workflows.js'

/**
 * The canvas layer behind the dot components. A scene places dots; this module owns everything
 * they share: one canvas sized to its host, one animation loop per window, theme colors, and the
 * rules for when nothing should move. A layer only runs while it is on screen and its scene asks
 * for more frames. With reduced motion it draws a single settled frame for each change.
 */

/** Theme colors by custom property. `ui-dot-tone` is the tone the CSS fallback draws with, so one override recolors both. */
export type DotColor =
  'accent' | 'brand' | 'canvas' | 'danger' | 'ink' | 'ink-muted' | 'ink-soft' | 'line' | 'success' | 'ui-dot-tone'

/** `rest` stops the loop, `drift` runs at about 30 frames a second, and `move` runs at full rate. */
export type DotPace = 'drift' | 'move' | 'rest'

export interface DotFrame {
  color: (name: DotColor) => string
  context: CanvasRenderingContext2D
  /**
   * The share of its dots a decorative scene may draw, from 1 down to `minDotDetail`. It drops
   * smoothly while frames are slow and is always 1 for a still frame. Scenes that show values must
   * ignore it; decorative scenes pass it to `dotDetailWeight`.
   */
  detail: number
  /** Seconds since the previous frame, capped so a background tab doesn't jump. 0 when still. */
  elapsed: number
  height: number
  /** Read the timeline in the same direction as the host's controls. */
  rtl: boolean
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
  /** Decorative scenes can respond to a tap. Data marks and drawing tools keep their own gestures. */
  ripple?: { area: HTMLElement; enabled?: () => boolean }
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

/** Rotated ellipse calls on a long Path2D get progressively slower in Chromium. Two
 * cubic halves keep the work per dot constant, within 0.1px for a 5px radius. */
const addEllipse = (path: Path2D, x: number, y: number, radius: number, flatness: number, angle: number): void => {
  // The major radius and the perpendicular control offset. At t=0.5 the curve
  // reaches 3/4 of this offset, exactly the minor radius.
  const ux = radius * Math.cos(angle)
  const uy = radius * Math.sin(angle)
  const vx = (-uy * flatness * 4) / 3
  const vy = (ux * flatness * 4) / 3

  path.moveTo(x + ux, y + uy)
  path.bezierCurveTo(x + ux + vx, y + uy + vy, x - ux + vx, y - uy + vy, x - ux, y - uy)
  path.bezierCurveTo(x - ux - vx, y - uy - vy, x + ux - vx, y + uy - vy, x + ux, y + uy)
}

/** Collects dots by color and opacity, so thousands of them take a handful of fills. */
export class DotBatch {
  // A single expanding wave per layer keeps quick successive taps bounded.
  ripple: { x: number; y: number; travel: number; strength: number } | undefined
  readonly #paths = new Map<string, (Path2D | undefined)[]>()

  add(color: string, alpha: number, originX: number, originY: number, size: number, flatness = 1, angle = 0): void {
    let x = originX
    let y = originY
    let radius = size
    const wave = this.ripple
    if (wave) {
      const dx = x - wave.x
      const dy = y - wave.y
      const distance = Math.hypot(dx, dy) || 1
      const offset = (distance - wave.travel) / 32

      if (Math.abs(offset) < 1) {
        const weight = (1 - offset * offset) ** 2 * wave.strength

        x += (dx / distance) * weight * 10
        y += (dy / distance) * weight * 10
        radius *= 1 + weight * 0.65
      }
    }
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

    if (flatness === 1) {
      path.moveTo(x + radius, y)
      path.arc(x, y, radius, 0, fullTurn)
    } else addEllipse(path, x, y, radius, flatness, angle)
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

/** Refresh when a web font arrives. Reading fonts.ready on every bind would force a style recalculation. */
export const watchDotFonts = (root: HTMLElement, refresh: () => void): (() => void) => {
  const fonts = root.ownerDocument.fonts

  fonts?.addEventListener('loadingdone', refresh)

  return () => {
    fonts?.removeEventListener('loadingdone', refresh)
  }
}

/** Marks a root for its CSS, without a style recalculation on every frame. */
export const markDots = (root: HTMLElement, state: 'live' | 'settled'): void => {
  if (root.dataset.dots !== state) root.dataset.dots = state
}

/** Attributes that change the theme or the motion of everything below them. */
const inheritedAttributes = ['data-ui-motion', 'dir']
const scopeAttributes = [
  ...inheritedAttributes,
  'class',
  'data-lumen-palette',
  'data-lumen-preset',
  'data-lumen-scheme',
  'data-theme',
  'data-tone',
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
    const themed =
      element === host.ownerDocument.documentElement ||
      scopeAttributes.some(name => name.startsWith('data-') && element?.hasAttribute(name))

    // A motion preference or reading direction can be set on a plain container after mount.
    observer.observe(element, { attributeFilter: themed ? scopeAttributes : inheritedAttributes, attributes: true })
  }

  for (const query of queries) query.addEventListener?.('change', onChange)

  return () => {
    observer.disconnect()

    for (const query of queries) query.removeEventListener?.('change', onChange)
  }
}

const readAppearance = (host: HTMLElement): Pick<DotFrame, 'color' | 'rtl'> => {
  const style = host.ownerDocument.defaultView?.getComputedStyle(host)
  const colors = new Map<DotColor, string>()

  const resolve = (name: DotColor): string => {
    let color = colors.get(name)

    if (!color) {
      const channels = style?.getPropertyValue(`--${name}`).trim()

      color = channels ? `hsl(${channels})` : style?.color || '#808080'

      colors.set(name, color)
    }

    return color
  }

  return { color: resolve, rtl: style?.direction === 'rtl' }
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
  { bleed = 0, ripple }: DotLayerOptions = {}
): DotLayer | undefined => {
  const view = host.ownerDocument.defaultView

  if (!view || typeof ResizeObserver !== 'function' || typeof IntersectionObserver !== 'function') return undefined

  const canvas = host.ownerDocument.createElement('canvas')
  const context = canvas.getContext('2d')

  if (!context || typeof Path2D !== 'function') return undefined

  const clock = dotClock(view)
  const dots = new DotBatch()
  const detail = new DotDetail()
  let box: LayerBox = { bottom: 0, height: 0, left: 0, right: 0, top: 0, width: 0 }
  let appearance = readAppearance(host)
  let last = 0
  let tick = 0
  let ratio = 1
  let still = isLumenWorkflowMotionReduced(host)
  let visible = false
  let destroyed = false
  let tappedAt = 0

  /** `interval` is the time since the previous animation frame, or 0 when there is none to compare. */
  const paint = (now: number, interval = 0): DotPace => {
    const elapsed = still || last === 0 ? 0 : Math.min(0.05, (now - last) / 1000)

    last = now

    context.setTransform(1, 0, 0, 1, 0, 0)

    context.clearRect(0, 0, canvas.width, canvas.height)

    context.setTransform(ratio, 0, 0, ratio, box.left * ratio, box.top * ratio)

    const frame: DotFrame = {
      color: appearance.color,
      context,
      detail: still ? 1 : detail.detail,
      elapsed,
      height: box.height,
      rtl: appearance.rtl,
      still,
      time: still ? stillDotTime : now / 1000,
      width: box.width
    }
    const start = view.performance.now()
    if (dots.ripple) {
      const age = Math.max(0, (now - tappedAt) / 1000)

      if (still || age >= 0.7) dots.ripple = undefined
      else {
        dots.ripple.travel = age * dotFieldMotion.rippleSpeed
        dots.ripple.strength = 1 - age / 0.7
      }
    }
    const pace = scene.draw(frame, dots)

    dots.paint(context)

    // A still frame draws everything and says nothing about animation cost.
    if (!still) detail.sample(view.performance.now() - start, interval, elapsed)

    return dots.ripple ? 'move' : pace
  }

  const running: RunningLayer = {
    frame: (now, deadline) => {
      if (!visible || !host.isConnected) {
        tick = 0

        return false
      }

      const interval = tick === 0 ? 0 : now - tick

      tick = now

      // A due ambient layer can yield for one display frame. Never delay input or starve a layer.
      if (
        pace === 'drift' &&
        last &&
        now - last < 48 &&
        (now - last < driftInterval || view.performance.now() >= deadline)
      )
        return true

      pace = paint(now, interval)

      const isRunning = pace !== 'rest' && !still

      if (!isRunning) tick = 0

      return isRunning
    }
  }

  let pace: DotPace = 'rest'

  const wake = (): void => {
    if (destroyed) return

    if (!visible) {
      scene.leave?.()

      return
    }

    if (box.width === 0 || box.height === 0) return

    if (still) {
      clock.remove(running)
      tick = 0
      paint(view.performance.now())

      return
    }

    // A layer that rested has no previous frame to measure from.
    if (pace === 'rest') {
      last = 0
      tick = 0
    }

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
    // A web font or an image can finish loading after the component was released.
    if (destroyed) return

    measure()

    wake()
  }

  const stopTaps =
    ripple &&
    watchDotTap(ripple.area, event => {
      if (!visible || still || ripple.enabled?.() === false) return
      const bounds = host.getBoundingClientRect()

      tappedAt = view.performance.now()
      dots.ripple = { x: event.clientX - bounds.left, y: event.clientY - bounds.top, travel: 0, strength: 1 }
      wake()
    })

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
    appearance = readAppearance(host)

    still = isLumenWorkflowMotionReduced(host)

    wake()
  })

  measure()

  resize.observe(host)

  intersection.observe(host)

  return {
    destroy: () => {
      destroyed = true
      clock.remove(running)

      resize.disconnect()

      intersection.disconnect()

      stopTaps?.()
      stopScope()

      canvas.remove()
    },
    refresh,
    wake
  }
}
