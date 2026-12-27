import { createDotLayer, type DotColor, type DotScene, markDots } from './dot-engine.js'
import {
  clampDot,
  createDotSurfacePlacement,
  dotSurfaceMotion,
  dotSurfaceScatter,
  followDot,
  layoutDotSurface,
  placeDotSurfaceDot,
  shakeDotSurface
} from './dot-model.js'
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
  const interactive = content?.hasAttribute('inert') ? null : content
  const readStatus = (): LumenDotSurfaceStatus => normalizeLumenDotSurfaceStatus(root.dataset.status)
  let status = readStatus()
  let scatter = dotSurfaceScatter[status]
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

  const placed = createDotSurfacePlacement()
  const { failureRate, looseRate, settledScatter, settleRate } = dotSurfaceMotion

  const settle = (settled: boolean): void => {
    interactive?.toggleAttribute('inert', !settled)
    if (layer) markDots(root, settled ? 'settled' : 'live')
  }

  const scene: DotScene = {
    draw: (frame, batch) => {
      const { color, context, height, still, time, width } = frame
      const { dots, gap } = surface
      const target = dotSurfaceScatter[status]

      scatter = followDot(scatter, target, frame, status === 'pending' ? looseRate : settleRate)

      failure = followDot(failure, status === 'error' ? 1 : 0, frame, failureRate)

      // The content fades in as the last dots reach their places.
      settle(status === 'ready' && scatter < settledScatter)

      if (status === 'ready' && scatter === 0) return 'rest'

      const main = color('ui-dot-tone')
      const [second, spark] = toneCompanions[normalizeLumenDotTone(root.dataset.tone)].map(color)
      const danger = color('danger')
      const shake = still ? 0 : shakeDotSurface(failure, time)
      const moment = { gap, height, scatter, time, width }

      for (const [index, dot] of dots.entries()) {
        placeDotSurfaceDot(dot, moment, placed)

        const { flatness, loose, radius, x, y } = placed
        const own = colors[index]
        const isOwn = showsContent && loose < 0.45

        let tone: string | undefined = main
        let { alpha } = placed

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

  if (status === 'ready') settle(true)
  else interactive?.setAttribute('inert', '')

  const observer = new MutationObserver(() => {
    const next = readStatus()

    if (next !== status) {
      status = next

      // Content that arrived with the result has its colors read before the dots settle on them.
      if (layer && status === 'ready') readColors()

      showsContent = status === 'ready' || (showsContent && status === 'pending')

      settle(!layer && status === 'ready')
    }

    layer?.wake()
  })

  observer.observe(root, { attributeFilter: ['data-status', 'data-tone'], attributes: true })

  return () => {
    observer.disconnect()

    interactive?.removeAttribute('inert')
    layer?.destroy()

    delete root.dataset.dots
  }
}
