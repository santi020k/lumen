/**
 * Browser behavior for the dot components. Each function takes a rendered component root, draws in
 * a canvas it adds, follows later attribute changes, and returns a cleanup function. The markup
 * works without it: a CSS lattice, the real text or the finished content is already there.
 */
import { bindLumenDotField } from './dot-field.js'
import { bindLumenWorldMapDots } from './dot-map.js'
import { bindLumenDotShape } from './dot-shape.js'
import { bindLumenDotSurface } from './dot-surface.js'
import { bindLumenDotVeil, bindLumenSecretValueDots } from './dot-veil.js'

export { bindLumenDotPreview } from './dot-preview.js'

export {
  bindLumenDotField,
  bindLumenDotShape,
  bindLumenDotSurface,
  bindLumenDotVeil,
  bindLumenSecretValueDots,
  bindLumenWorldMapDots
}

type DotBinder = (root: HTMLElement) => () => void

/**
 * Loads a drawing the first time a page uses it, so a page with one dot component doesn't download
 * the globe or the player. If it can't load, the markup under it stays as it is.
 */
const lazy =
  (load: () => Promise<DotBinder>): DotBinder =>
  root => {
    let isActive = true
    let cleanup: (() => void) | undefined

    const start = async (): Promise<void> => {
      try {
        const bind = await load()

        if (isActive) cleanup = bind(root)
      } catch {
        // The page keeps its fallback.
      }
    }

    void start()

    return () => {
      isActive = false

      cleanup?.()
    }
  }

export const bindLumenDotChart: DotBinder = lazy(async () => (await import('./dot-chart.js')).bindLumenDotChart)

export const bindLumenDotCursor: DotBinder = lazy(async () => (await import('./dot-cursor.js')).bindLumenDotCursor)

export const bindLumenDotEffect: DotBinder = lazy(async () => (await import('./dot-effects.js')).bindLumenDotEffect)

export const bindLumenDotFlow: DotBinder = lazy(async () => (await import('./dot-flow.js')).bindLumenDotFlow)

export const bindLumenDotGlobe: DotBinder = lazy(async () => (await import('./dot-globe.js')).bindLumenDotGlobe)

export const bindLumenDotImage: DotBinder = lazy(async () => (await import('./dot-image.js')).bindLumenDotImage)

export const bindLumenDotProgress: DotBinder = lazy(
  async () => (await import('./dot-progress.js')).bindLumenDotProgress
)

export const bindLumenDotWave: DotBinder = lazy(async () => (await import('./dot-wave.js')).bindLumenDotWave)

const binders: Readonly<Record<string, DotBinder>> = {
  chart: bindLumenDotChart,
  cursor: bindLumenDotCursor,
  effect: bindLumenDotEffect,
  field: bindLumenDotField,
  flow: bindLumenDotFlow,
  globe: bindLumenDotGlobe,
  image: bindLumenDotImage,
  map: bindLumenWorldMapDots,
  progress: bindLumenDotProgress,
  secret: bindLumenSecretValueDots,
  shape: bindLumenDotShape,
  surface: bindLumenDotSurface,
  veil: bindLumenDotVeil,
  wave: bindLumenDotWave
}

/** Runs the behavior named by the root's `data-ui-dots`; any other value does nothing. */
export const bindLumenDots = (root: HTMLElement): (() => void) => {
  const kind = root.dataset.uiDots ?? ''

  return Object.hasOwn(binders, kind) ? (binders[kind]?.(root) ?? (() => undefined)) : () => undefined
}
