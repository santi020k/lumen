import { resolveLumenRouteMove } from '@santi020k/lumen-core'

export interface LumenAstroRouteMotionOptions {
  /** Pans between numbered archive pages such as /blog/2/; off by default. */
  archivePages?: boolean | undefined
  /**
   * Maps a pathname to its canonical form before comparison, for example stripping a locale
   * prefix so the same page in another language only fades.
   */
  normalizePath?: ((pathname: string) => string) | undefined
  /** Elements whose `href` attributes are the section roots, in navigation order. */
  sectionSelector?: string | undefined
}

/** Section roots from the marked links; links without an href, such as the current page, are skipped. */
const readSections = (selector: string): string[] =>
  [...document.querySelectorAll(selector)].flatMap(link => {
    const href = link.getAttribute('href')?.trim()

    if (!href) return []

    try {
      return [new URL(href, document.baseURI).pathname]
    } catch {
      return []
    }
  })

interface RouteSwap {
  direction: string
  finished: Promise<unknown>
  from: URL
  root: HTMLElement
  to: URL
}

type RouteSwapFields = Record<'direction' | 'from' | 'newDocument' | 'to' | 'viewTransition', unknown>

const hasRouteSwapFields = (event: Event): event is Event & RouteSwapFields =>
  'direction' in event && 'from' in event && 'newDocument' in event && 'to' in event && 'viewTransition' in event

const readFinished = (viewTransition: unknown): Promise<unknown> | undefined => {
  if (typeof viewTransition !== 'object' || viewTransition === null || !('finished' in viewTransition)) return undefined

  const { finished } = viewTransition

  return finished instanceof Promise ? finished : undefined
}

/** Reads Astro's `astro:before-swap` event without depending on its client module types. */
const readRouteSwap = (event: Event): RouteSwap | undefined => {
  if (!hasRouteSwapFields(event)) return undefined

  const { direction, from, newDocument, to, viewTransition } = event
  const finished = readFinished(viewTransition)

  if (typeof direction !== 'string' || !(from instanceof URL) || !(to instanceof URL)) return undefined

  if (!(newDocument instanceof Document) || !finished) return undefined

  return { direction, finished, from, root: newDocument.documentElement, to }
}

let moves = 0

/**
 * Marks each ClientRouter navigation with the way it moves, for the opt-in
 * `@santi020k/lumen/styles/route-motion.css` presets: `data-ui-route-motion` on the incoming
 * root (Astro copies it onto the page), and `data-ui-route-glide` when the current section
 * changes. Section roots come from `[data-ui-route-section]` links in navigation order. The marks
 * clear once the transition settles. Returns a cleanup.
 */
export const bindLumenRouteMotion = (options: LumenAstroRouteMotionOptions = {}): (() => void) => {
  const selector = options.sectionSelector ?? 'a[data-ui-route-section]'

  const onBeforeSwap = (event: Event): void => {
    const swap = readRouteSwap(event)

    if (!swap) return

    const sections = readSections(selector)

    const move = resolveLumenRouteMove({
      archivePages: options.archivePages,
      direction: swap.direction,
      from: swap.from,
      normalizePath: options.normalizePath,
      sections,
      to: swap.to
    })

    const current = ++moves

    swap.root.dataset.uiRouteMotion = move.motion

    swap.root.toggleAttribute('data-ui-route-glide', move.glide)

    swap.finished
      .finally(() => {
        if (current !== moves) return

        delete document.documentElement.dataset.uiRouteMotion

        document.documentElement.removeAttribute('data-ui-route-glide')
      })
      .catch(() => undefined)
  }

  document.addEventListener('astro:before-swap', onBeforeSwap)

  return () => {
    document.removeEventListener('astro:before-swap', onBeforeSwap)
  }
}
