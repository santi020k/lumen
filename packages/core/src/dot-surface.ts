import {
  clampDot,
  createDotLayer,
  createDotRandom,
  type DotColor,
  type DotScene,
  followDot,
  markDots,
  peakDot
} from './dot-engine.js'
import {
  type LumenDotSurfaceStatus,
  type LumenDotTone,
  normalizeLumenDotSurfaceStatus,
  normalizeLumenDotTone
} from './dot-options.js'
import { createDotColorSampler, type DotColorSampler } from './dot-regions.js'

/** Second and spark colors of the loose dots; most dots take the tone itself. */
const toneCompanions: Readonly<Record<LumenDotTone, readonly [DotColor, DotColor]>> = {
  accent: ['brand', 'ink-soft'],
  brand: ['accent', 'ink-soft'],
  neutral: ['ink-muted', 'brand']
}

/** How scattered the lattice rests in each status; an error keeps a slightly loose edge. */
const statusScatter: Readonly<Record<LumenDotSurfaceStatus, number>> = { error: 0.14, pending: 1, ready: 0 }

const maxSurfaceDots = 3600

interface SurfaceDot {
  /** Distance a stray dot leaves the surface, or 0 for a dot that stays. */
  drift: number
  hue: number
  phase: number
  scale: number
  speed: number
  x: number
  y: number
}

const isOutsideCorner = (x: number, y: number, width: number, height: number, radius: number): boolean => {
  const dx = Math.max(radius - x, x - (width - radius), 0)
  const dy = Math.max(radius - y, y - (height - radius), 0)

  return dx * dx + dy * dy > radius * radius
}

/** A regular lattice over the surface, with seeded variation for size, tumble and stray dust. */
export const layoutDotSurface = (
  width: number,
  height: number,
  radius: number
): { dots: SurfaceDot[]; gap: number } => {
  const gap = Math.max(clampDot(width / 60, 5, 9), Math.sqrt((width * height) / maxSurfaceDots))
  const columns = Math.max(1, Math.round(width / gap))
  const rows = Math.max(1, Math.round(height / gap))
  const random = createDotRandom(7)
  const corner = Math.min(radius, width / 2, height / 2)
  const dots: SurfaceDot[] = []

  for (let row = 0; row < rows; row += 1) {
    for (let column = 0; column < columns; column += 1) {
      const x = ((column + 0.5) * width) / columns
      const y = ((row + 0.5) * height) / rows
      const dot = {
        drift: random() < 0.13 ? random() : 0,
        hue: random(),
        phase: random() * Math.PI * 2,
        scale: random(),
        speed: 0.6 + random() * 0.9,
        x,
        y
      }

      if (corner === 0 || !isOutsideCorner(x, y, width, height, corner)) dots.push(dot)
    }
  }

  return { dots, gap }
}

const readRadius = (root: HTMLElement, content: HTMLElement | null): number => {
  const view = root.ownerDocument.defaultView
  const radii = [root, content?.firstElementChild].map(element =>
    element ? Number.parseFloat(view?.getComputedStyle(element).borderTopLeftRadius ?? '') || 0 : 0
  )

  return Math.max(...radii)
}

/**
 * Runs a DotSurface: its content comes apart into dots while `data-status` is `pending`, settles
 * into the content's own colors for `ready`, and settles in the danger color for `error`.
 */
export const bindLumenDotSurface = (root: HTMLElement): (() => void) => {
  const content = root.querySelector<HTMLElement>(':scope > .ui-dot-surface__content')
  const readStatus = (): LumenDotSurfaceStatus => normalizeLumenDotSurfaceStatus(root.dataset.status)
  let status = readStatus()
  let scatter = statusScatter[status]
  let failure = status === 'error' ? 1 : 0
  // Leaving `ready` starts from the content's own colors; an error never had them.
  let showsContent = status === 'ready'
  let surface: ReturnType<typeof layoutDotSurface> = { dots: [], gap: 8 }
  let sample: DotColorSampler = () => undefined
  let colors: (string | undefined)[] = []

  const readColors = (): void => {
    if (content) sample = createDotColorSampler(content, root)

    colors = surface.dots.map(dot => sample(dot.x, dot.y))
  }

  const settle = (settled: boolean): void => {
    markDots(root, settled ? 'settled' : 'live')
  }

  const scene: DotScene = {
    draw: (frame, batch) => {
      const { color, context, height, still, time, width } = frame
      const { dots, gap } = surface
      const target = statusScatter[status]

      scatter = followDot(scatter, target, frame, status === 'pending' ? 2.6 : 2.2)

      failure = followDot(failure, status === 'error' ? 1 : 0, frame, 5)

      // The content fades in as the last dots reach their places.
      settle(status === 'ready' && scatter < 0.2)

      if (status === 'ready' && scatter === 0) return 'rest'

      const main = color('ui-dot-tone')
      const [second, spark] = toneCompanions[normalizeLumenDotTone(root.dataset.tone)].map(color)
      const danger = color('danger')
      const shake = still ? 0 : Math.sin(time * 34) * failure * (1 - failure) * 16
      const sweep = ((time * 0.42) % 2.3) - 0.4
      const reach = Math.max(width, height) * 0.2

      for (const [index, dot] of dots.entries()) {
        const loose = clampDot(scatter * 1.7 - (1 - dot.x / width) * 0.7)
        const flow = Math.sin(dot.x * 0.018 + time * 0.8) * Math.cos(dot.y * 0.022 - time * 0.6)
        const turn = time * dot.speed + dot.phase
        let x = dot.x + loose * gap * (Math.cos(turn) * 0.42 * dot.scale + flow * 0.5)
        let y = dot.y + loose * gap * (Math.sin(turn * 0.9) * 0.42 * dot.scale + flow * 0.35)

        if (dot.drift > 0) {
          const fromX = dot.x / width - 0.5
          const fromY = dot.y / height - 0.5
          const length = Math.hypot(fromX, fromY) || 1
          const away = loose * dot.drift * dot.drift * reach * (0.75 + 0.25 * Math.sin(time * 0.7 + dot.phase))

          x += (fromX / length) * away

          y += (fromY / length) * away
        }

        const light = peakDot(((dot.x + dot.y * 0.45) / width - sweep) * 5) * loose
        const twinkle = (0.5 + 0.5 * Math.sin(time * 1.8 * dot.speed + dot.phase)) ** 2
        const radius = gap * (0.4 * (1 - loose) + loose * (0.1 + 0.3 * twinkle * dot.scale + 0.16 * light))
        const flatness = 1 - loose * 0.75 * Math.abs(Math.sin(time * 1.2 * dot.speed + dot.phase))
        const own = colors[index]
        const isOwn = showsContent && loose < 0.45

        let tone: string | undefined = main
        let alpha = clampDot(0.35 + 0.35 * twinkle + 0.5 * light - (dot.drift > 0 ? 0.15 : 0), 0.15)

        if (dot.hue >= 0.78) tone = spark
        else if (dot.hue >= 0.5) tone = second

        if (failure > 0.5) {
          tone = danger

          alpha = 0.85
        } else if (isOwn) {
          // Where the content shows nothing, its dots fade away instead of settling.
          tone = own ?? tone

          alpha = own ? 1 : loose
        }

        batch.add(tone ?? danger, alpha, x + shake, y, radius, flatness, dot.phase)
      }

      batch.paint(context, status === 'ready' ? clampDot(scatter * 6) : 1)

      if (status === 'pending') {
        if (scatter > 0.9) showsContent = false

        return scatter > 0.98 ? 'drift' : 'move'
      }

      return scatter === target && failure === (status === 'error' ? 1 : 0) ? 'rest' : 'move'
    },
    layout: (width, height) => {
      surface = layoutDotSurface(width, height, readRadius(root, content))

      readColors()
    },
    // Finished content must not wait for someone to scroll to it: a screen reader can read it from here.
    leave: () => {
      if (status !== 'ready') return

      scatter = 0

      settle(true)
    }
  }

  const layer = createDotLayer(root, scene, { bleed: 0.2 })

  if (!layer) return () => undefined

  if (status === 'ready') settle(true)

  const observer = new MutationObserver(() => {
    const next = readStatus()

    if (next !== status) {
      status = next

      // Content that arrived with the result has its colors read before the dots settle on them.
      if (status === 'ready') readColors()

      showsContent = status === 'ready' || (showsContent && status === 'pending')

      settle(false)
    }

    layer.wake()
  })

  observer.observe(root, { attributeFilter: ['data-status', 'data-tone'], attributes: true })

  return () => {
    observer.disconnect()

    layer.destroy()

    delete root.dataset.dots
  }
}
