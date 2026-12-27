import { createDotLayer, type DotLayer, type DotScene, markDots } from './dot-engine.js'
import { clampDot, createDotRandom, followDot, layoutDotShape, peakDot } from './dot-model.js'
import { normalizeLumenDotCount } from './dot-options.js'
import { countLumenDotProgress, createLumenDotProgressModel } from './dot-progress-model.js'
import { loadSvg, maskContext, maskFrom } from './dot-shape.js'

const fallSeconds = 0.95
/** The last dot of a change starts at most this long after the first. */
const longestStagger = 1.2
const rippleSeconds = 2

interface ProgressDot {
  delay: number
  /** How much of the dot is in place, from 0 to 1. */
  present: number
  phase: number
  scale: number
  /** 0 while the dot is waiting and 1 once it counts. */
  settled: number
  targetX: number
  targetY: number
  x: number
  y: number
}

const numberFrom = (value: string | null | undefined): number | undefined => {
  const parsed = value ? Number(value) : Number.NaN

  return Number.isFinite(parsed) ? parsed : undefined
}

const readAmounts = (root: HTMLElement): ReturnType<typeof createLumenDotProgressModel> =>
  createLumenDotProgressModel({
    max: numberFrom(root.getAttribute('aria-valuemax')),
    pending: numberFrom(root.dataset.pending),
    value: numberFrom(root.getAttribute('aria-valuenow'))
  })

/**
 * Runs a DotProgress: its SVG becomes a stack of dots that fills from the bottom. New dots fall in,
 * pending ones hover above the level, and reaching the maximum sends one ripple through the shape.
 */
export const bindLumenDotProgress = (root: HTMLElement): (() => void) => {
  const random = createDotRandom(97)
  let dots: ProgressDot[] = []
  let gap = 8
  let filled = 0
  let waiting = 0
  let ripple = rippleSeconds
  let picture: { image: HTMLImageElement; source: string } | undefined
  let disposed = false
  let layer: DotLayer | undefined

  const requestPicture = async (svg: SVGSVGElement, source: string): Promise<void> => {
    try {
      const image = await loadSvg(svg)

      if (disposed) return

      picture = { image, source }

      layer?.refresh()
    } catch {
      // Without the image, for example under a strict content policy, the shape keeps its CSS level.
      dots = []

      delete root.dataset.dots
    }
  }

  const place = (width: number, height: number): void => {
    const svg = root.querySelector('svg')
    const context = maskContext(root)

    if (!svg || !context) return

    const source = svg.outerHTML

    if (picture?.source !== source) {
      void requestPicture(svg, source)

      return
    }

    const origin = root.getBoundingClientRect()
    const box = svg.getBoundingClientRect()

    context.drawImage(picture.image, box.left - origin.left, box.top - origin.top, box.width, box.height)

    const mask = maskFrom(context, context.canvas.width, context.canvas.height)

    if (!mask) return

    const layout = layoutDotShape(
      mask,
      { height, width },
      {
        count: normalizeLumenDotCount(root.dataset.count),
        gap: clampDot(Math.min(box.width, box.height) / 30, 5, 14)
      }
    )
    const points = layout.points.sort((first, second) => second.y - first.y || first.x - second.x)
    const previous = dots

    gap = layout.gap

    const counts = countLumenDotProgress(readAmounts(root), points.length)

    filled = counts.filled

    waiting = counts.waiting

    dots = points.map((point, index) => {
      const old = previous[Math.floor((index * previous.length) / points.length)]

      return {
        delay: 0,
        phase: old?.phase ?? random() * Math.PI * 2,
        present: index < filled + waiting ? 1 : 0,
        scale: old?.scale ?? random(),
        settled: index < filled ? 1 : 0,
        targetX: point.x,
        targetY: point.y,
        x: old?.x ?? point.x,
        y: old?.y ?? point.y
      }
    })
  }

  const update = (amounts: ReturnType<typeof readAmounts>): void => {
    const before = filled + waiting
    const wasFull = dots.length > 0 && filled === dots.length
    const counts = countLumenDotProgress(amounts, dots.length)

    filled = counts.filled

    waiting = counts.waiting

    const after = filled + waiting
    const changed = Math.abs(after - before)
    const stagger = Math.min(0.045, longestStagger / Math.max(1, changed))
    const first = after > before ? before : before - 1

    for (let index = Math.min(before, after); index < Math.max(before, after); index += 1) {
      const dot = dots[index]

      if (dot) dot.delay = Math.abs(index - first) * stagger
    }

    if (!wasFull && dots.length > 0 && filled === dots.length) ripple = -1.2

    layer?.wake()
  }

  const scene: DotScene = {
    draw: (frame, batch) => {
      const { color, elapsed, height, still, time, width } = frame

      if (dots.length === 0) return 'rest'

      markDots(root, 'live')

      const empty = color('ink-muted')
      const tone = color('ui-dot-tone')
      const loose = color(root.dataset.tone === 'accent' ? 'brand' : 'accent')

      ripple = still ? rippleSeconds : Math.min(rippleSeconds, ripple + elapsed)

      let moving = ripple < rippleSeconds

      for (const [index, dot] of dots.entries()) {
        const isPresent = index < filled + waiting
        const target = isPresent ? 1 : 0
        const settledTarget = index < filled ? 1 : 0

        dot.x = followDot(dot.x, dot.targetX, frame, 4 + dot.scale * 4)

        dot.y = followDot(dot.y, dot.targetY, frame, 4 + dot.scale * 4)

        dot.settled = followDot(dot.settled, settledTarget, frame, 7)

        if (still) dot.present = target
        else if (dot.present !== target) {
          moving = true

          dot.delay -= elapsed

          if (dot.delay <= 0) dot.present = clampDot(dot.present + ((isPresent ? 1 : -2) * elapsed) / fallSeconds)
        }

        if (dot.settled !== settledTarget || dot.x !== dot.targetX || dot.y !== dot.targetY) moving = true
        if (dot.present < 1) batch.add(empty, 0.4, dot.x, dot.y, gap * 0.17)
        if (dot.present === 0) continue

        const { present } = dot
        const bounce = 1 - 0.07 * Math.sin(((present - 0.62) / 0.38) * Math.PI)
        const landing = present < 0.62 ? (present / 0.62) ** 2 : bounce
        const fall = isPresent ? landing : 1
        const lift = isPresent ? 0 : (1 - present) * 50
        const drift = (1 - dot.settled) * gap * 0.3
        const ring = (Math.hypot(dot.x - width / 2, dot.y - height / 2) - ripple * 260) / 40
        const wave = ripple < rippleSeconds ? peakDot(ring) : 0

        batch.add(
          dot.settled > 0.5 ? tone : loose,
          isPresent ? clampDot(present * 5) : present,
          dot.x + (1 - fall) * (dot.scale - 0.5) * 90 + Math.cos(time * 2 + dot.phase) * drift,
          dot.y - (1 - fall) * (dot.y + 20) - lift + Math.sin(time * 2.3 + dot.phase) * drift,
          gap * (0.45 - 0.13 * (1 - dot.settled)) * (1 + wave * 0.5)
        )
      }

      if (moving) return 'move'

      return waiting > 0 ? 'drift' : 'rest'
    },
    layout: place
  }

  layer = createDotLayer(root, scene)

  const observer = new MutationObserver(records => {
    // The SVG is also the live level in print, forced colors and browsers without canvas.
    const amounts = readAmounts(root)
    const { percentage, pendingPercentage } = amounts

    root.style.setProperty('--ui-dot-progress-value', `${percentage}%`)
    root.style.setProperty('--ui-dot-progress-waiting', `${percentage + pendingPercentage}%`)

    if (!layer) return

    const isShape = records.some(
      record =>
        record.attributeName === 'data-count' ||
        (record.target !== root && !(record.target instanceof HTMLCanvasElement))
    )

    if (isShape) layer.refresh()
    else update(amounts)
  })

  observer.observe(root, {
    attributeFilter: ['aria-valuemax', 'aria-valuenow', 'd', 'data-count', 'data-pending', 'data-tone', 'viewBox'],
    attributes: true,
    childList: true,
    subtree: true
  })

  return () => {
    disposed = true

    observer.disconnect()

    layer?.destroy()

    delete root.dataset.dots
  }
}
