import { createDotLayer, type DotScene, markDots } from './dot-engine.js'
import { lumenDotFlowLimits } from './dot-flow-model.js'
import { clampDot, createDotRandom, followDot, rampDot } from './dot-model.js'

/** Where both sides meet, as a share of the width. */
const neck = 0.42
const flowRate = 0.062
/** Keeps the outer dots of a band inside its label's height. */
const edgeSpace = 8
/** Spreads the dots evenly along the stream, whatever their number. */
const goldenShare = 0.618_033_988_7

interface FlowBand {
  /** Share of the total where the band starts and ends. */
  from: number
  height: number
  isPending: boolean
  to: number
  top: number
}

interface FlowDot {
  /** Position along the stream, from 0 to 1. */
  along: number
  phase: number
  presence: number
  scale: number
  shown: number
  speed: number
  y: number | undefined
}

const readItems = (root: HTMLElement, side: 'sources' | 'targets'): HTMLElement[] => [
  ...root.querySelectorAll<HTMLElement>(`.ui-dot-flow__${side} > li`)
]

const readShare = (item: HTMLElement): number => {
  const share = Number(item.dataset.share)

  return Number.isFinite(share) && share > 0 ? share : 0
}

/** Centers each band on its label. One scale for both sides keeps their widths comparable. */
const layoutBands = (items: readonly HTMLElement[], origin: number, pixels: number): FlowBand[] => {
  let from = 0

  return items.map(item => {
    const share = readShare(item)
    const bounds = item.getBoundingClientRect()
    const height = share * pixels
    const band = {
      from,
      height,
      isPending: item.dataset.status === 'pending',
      to: from + share,
      top: bounds.top - origin + (bounds.height - height) / 2
    }

    from += share

    return band
  })
}

/** Pixels for the whole total, as large as the tightest label allows. */
const measureScale = (items: readonly HTMLElement[]): number =>
  Math.min(...items.map(item => (item.getBoundingClientRect().height - edgeSpace) / Math.max(1e-6, readShare(item))))

/**
 * Runs a DotFlow: one stream of dots from the labels on one side to the labels on the other. Each dot
 * keeps its share of the stream the whole way, so the widths are the real amounts.
 */
export const bindLumenDotFlow = (root: HTMLElement): (() => void) => {
  const plot = root.querySelector<HTMLElement>('.ui-dot-flow__plot')

  if (!plot) return () => undefined

  const random = createDotRandom(23)
  let dots: FlowDot[] = []
  let sources: FlowBand[] = []
  let targets: FlowBand[] = []
  let middle = { height: 0, top: 0 }
  let radius = 3
  let hovered = -1

  const pressed = (): number =>
    readItems(root, 'targets').findIndex(item => item.querySelector('[aria-pressed="true"]') !== null)

  const scene: DotScene = {
    draw: (frame, batch) => {
      const { color, elapsed, still, time, width } = frame

      markDots(root, 'live')

      const incoming = color('ink-muted')
      const tone = color('ui-dot-tone')
      const loose = color(root.dataset.tone === 'accent' ? 'brand' : 'accent')
      const focus = hovered >= 0 ? hovered : pressed()
      const count = dots.length
      let isEasing = false

      for (const [index, dot] of dots.entries()) {
        const lane = (index + 0.5) / count

        dot.along += elapsed * flowRate * dot.speed

        const restarts = dot.along >= 1

        if (restarts) dot.along -= 1

        const { along } = dot
        const isIncoming = along < neck
        const bandIndex = (isIncoming ? sources : targets).findIndex(band => lane < band.to)
        const band = (isIncoming ? sources : targets)[bandIndex]
        const center = middle.top + lane * middle.height
        const reach = isIncoming ? 1 - rampDot(0, neck - 0.03, along) : rampDot(neck + 0.03, 0.86, along)
        const pending = band?.isPending && !isIncoming ? rampDot(neck + 0.05, 0.8, along) : 0
        const edge = band ? band.top + ((lane - band.from) / (band.to - band.from)) * band.height : center
        const goal = center + (edge - center) * reach

        dot.y = dot.y === undefined || restarts || still ? goal : dot.y + (goal - dot.y) * (1 - Math.exp(-elapsed * 9))

        // A lane that one side doesn't cover starts or ends where the streams meet.
        const isCovered = band !== undefined || Math.abs(along - neck) < 0.04
        const others = isIncoming ? 0.4 : 0.12

        dot.shown = followDot(dot.shown, isCovered ? 1 : 0, frame, 5)

        const presence = focus < 0 || (!isIncoming && bandIndex === focus) ? 1 : others

        dot.presence = followDot(dot.presence, presence, frame, 7)

        if (Math.abs(dot.presence - presence) > 0.05) isEasing = true

        const ends = rampDot(0, 0.04, along) * (1 - rampDot(pending > 0 ? 0.86 : 0.965, 1, along))
        const wander = pending * (5 + 9 * dot.scale)
        const passed = along > neck - 0.05 + dot.scale * 0.1 ? tone : incoming

        batch.add(
          pending > 0.05 ? loose : passed,
          dot.shown * dot.presence * ends * (pending > 0 ? 0.5 + 0.5 * dot.scale : 0.9),
          along * width + Math.sin(time * 1.3 + dot.phase) * wander,
          dot.y + Math.cos(time * 1.6 + dot.phase) * wander * 0.8,
          radius * (0.8 + 0.35 * dot.scale - pending * 0.25)
        )
      }

      if (count === 0) return 'rest'

      return isEasing ? 'move' : 'drift'
    },
    layout: (width, height) => {
      const from = readItems(root, 'sources')
      const to = readItems(root, 'targets')

      if (from.length + to.length === 0) {
        dots = []

        return
      }

      const origin = plot.getBoundingClientRect().top
      const pixels = Math.min(measureScale([...from, ...to]), height)
      const count = clampDot(Math.round(Number(root.dataset.dotCount)) || 0, 0, lumenDotFlowLimits.dots)

      sources = layoutBands(from, origin, pixels)

      targets = layoutBands(to, origin, pixels)

      middle = { height: pixels * 0.66, top: (height - pixels * 0.66) / 2 }

      radius = clampDot(Math.sqrt((width * pixels * 0.85) / Math.max(1, count)) * 0.3, 1.2, 3.4)

      while (dots.length < count) {
        dots.push({
          along: (dots.length * goldenShare) % 1,
          phase: random() * Math.PI * 2,
          presence: 1,
          scale: random(),
          shown: 1,
          speed: 0.9 + random() * 0.2,
          y: undefined
        })
      }

      dots.length = count
    }
  }

  const layer = createDotLayer(plot, scene)

  if (!layer) return () => undefined

  const abort = new AbortController()
  const { signal } = abort

  const hover = (event: Event): void => {
    const item = event.target instanceof Element ? event.target.closest('.ui-dot-flow__targets > li') : null
    const next = item instanceof HTMLElement ? readItems(root, 'targets').indexOf(item) : -1

    if (next === hovered) return

    hovered = next

    layer.wake()
  }

  root.addEventListener('pointerover', hover, { passive: true, signal })

  root.addEventListener(
    'pointerleave',
    () => {
      hovered = -1

      layer.wake()
    },
    { signal }
  )

  root.addEventListener(
    'click',
    event => {
      const button =
        event.target instanceof Element ? event.target.closest('.ui-dot-flow__targets [aria-pressed]') : null

      if (!button || event.defaultPrevented) return

      const isPressed = button.getAttribute('aria-pressed') === 'true'

      for (const other of root.querySelectorAll('.ui-dot-flow__targets [aria-pressed]'))
        other.setAttribute('aria-pressed', String(other === button && !isPressed))

      layer.wake()
    },
    { signal }
  )

  const observer = new MutationObserver(records => {
    if (records.some(record => !(record.target instanceof HTMLCanvasElement) && record.target !== plot)) layer.refresh()
  })

  observer.observe(root, {
    attributeFilter: ['data-dot-count', 'data-share', 'data-status', 'data-tone'],
    attributes: true,
    childList: true,
    subtree: true
  })

  return () => {
    abort.abort()

    observer.disconnect()

    layer.destroy()

    delete root.dataset.dots
  }
}
