import { resolveLumenRouteMove } from '@santi020k/lumen-core'

/*
 * Route motion for the starter's native cross-document view transitions. `starter.css` opts every page
 * in (unless the visitor prefers reduced motion) and holds the header still; this script only decorates
 * the transition the browser already runs:
 *
 * - It marks the root with `data-ui-route-motion` (next, prev, deeper, up or fade, from Lumen's
 *   `resolveLumenRouteMove`), so the page pans along the header navigation, rises into a post, and
 *   settles back to the blog.
 * - It names one matching pair of elements on both pages, so a post's cover and title morph between its
 *   blog card and the post. A group marks its parts with `data-starter-motion-part`, its post with
 *   `data-starter-motion-key`, and the page that holds its counterpart with `data-starter-motion-pair`.
 *
 * The old page decides on `pageswap` and hands the move to the next page in session storage, because this
 * module can load after the next page's first frame. A small inline script in the layout's head applies
 * the hand-over before that frame. When this module is ready in time, `pagereveal` decides again from
 * `navigation.activation`, which also covers pages restored from the back-forward cache. Everything clears
 * once the transition finishes. Browsers without these events keep a plain cross-fade or a plain navigation.
 */

const root = document.documentElement
/** Session storage key of the hand-over, `{ url, motion, css }`; the layout's head reads and removes it. */
const storageKey = 'lumen-starter-route-motion'
/** `id` of the `<style>` element the layout's head adds for the hand-over's `css`. */
const styleId = 'starter-route-motion'
const sectionSelector = '.starter-header [data-slot="site-header-nav"] a[href]'
const groupSelector = '[data-starter-motion-key][data-starter-motion-pair]'
const named = new Set<HTMLElement>()
let moves = 0

/** Pathname without a trailing slash, so `/blog` and `/blog/` compare equal. */
const pathOf = (value: string): string | undefined => {
  let path: string

  try {
    path = new URL(value, document.baseURI).pathname
  } catch {
    return undefined
  }

  while (path.length > 1 && path.endsWith('/')) path = path.slice(0, -1)

  return path
}

/** A `view-transition-name` must be a CSS identifier; anything else in a post id becomes a hyphen. */
const toIdent = (value: string): string => value.replaceAll(/[^\w-]/gu, '-')

/** Template pages in navigation order, read from the header so a removed template drops out. */
const readSections = (): string[] =>
  [...document.querySelectorAll(sectionSelector)].flatMap(link => {
    const path = pathOf(link.getAttribute('href') ?? '')

    return path === undefined ? [] : [path]
  })

/**
 * Only visible, on-screen parts morph: one far below the fold would fly in from outside the page, and one
 * inside a scroll reveal that has not revealed yet would morph into nothing.
 */
const isOnScreen = (element: Element): boolean => {
  const { bottom, height, top, width } = element.getBoundingClientRect()
  const inView = width > 0 && height > 0 && bottom > 0 && top < window.innerHeight

  return inView && element.checkVisibility({ opacityProperty: true, visibilityProperty: true })
}

const isTransitionAnimation = ({ effect }: Animation): boolean =>
  effect instanceof KeyframeEffect && (effect.pseudoElement?.startsWith('::view-transition') ?? false)

const reset = (): void => {
  delete root.dataset.uiRouteMotion

  document.getElementById(styleId)?.remove()

  for (const element of named) element.style.removeProperty('view-transition-name')

  named.clear()
}

interface SharedPart {
  element: HTMLElement
  key: string
  name: string
  part: string
}

/** The on-screen parts of the one group whose counterpart lives on `pairPath`. */
const findSharedParts = (pairPath: string): SharedPart[] => {
  const group = [...document.querySelectorAll<HTMLElement>(groupSelector)].find(
    candidate => pathOf(candidate.dataset.starterMotionPair ?? '') === pairPath
  )
  const key = group?.dataset.starterMotionKey

  if (!group || !key) return []

  const parts = new Map<string, SharedPart>()

  for (const element of group.querySelectorAll<HTMLElement>('[data-starter-motion-part]')) {
    const part = element.dataset.starterMotionPart ?? ''
    const name = `starter-motion-${toIdent(key)}-${toIdent(part)}`

    if (part && !parts.has(name) && isOnScreen(element)) parts.set(name, { element, key, name, part })
  }

  return [...parts.values()]
}

const nameParts = (parts: readonly SharedPart[]): void => {
  for (const { element, name } of parts) {
    element.style.setProperty('view-transition-name', name)

    named.add(element)
  }
}

/** Names the same part of the same post on the next page, before its first frame. */
const counterpartRule = ({ key, name, part }: SharedPart): string => {
  const selector = `[data-starter-motion-key="${CSS.escape(key)}"] [data-starter-motion-part="${CSS.escape(part)}"]`

  return `${selector} { view-transition-name: ${name}; }`
}

/** A history step to an earlier entry replays the forward move in reverse. */
const isBack = (activation: NavigationActivation): boolean =>
  activation.navigationType === 'traverse' && activation.from !== null && activation.entry.index < activation.from.index

const resolveMotion = (activation: NavigationActivation, from: string, to: string): string => {
  const direction = isBack(activation) ? 'back' : 'forward'

  return resolveLumenRouteMove({ direction, from, sections: readSections(), to }).motion
}

/** Clears the marks once the transition settles, unless a newer one has taken over. */
const settle = (transition: ViewTransition): void => {
  const current = ++moves

  transition.finished
    .finally(() => {
      if (current === moves) reset()
    })
    .catch(() => undefined)
}

// The old page: name its half of the pair before the browser captures it, and hand the move over.
window.addEventListener('pageswap', event => {
  reset()

  const { activation, viewTransition } = event
  const to = activation?.entry.url

  if (!viewTransition || !activation || !to) return

  const pairPath = pathOf(to)
  const parts = pairPath === undefined ? [] : findSharedParts(pairPath)
  const motion = resolveMotion(activation, window.location.href, to)

  nameParts(parts)

  try {
    sessionStorage.setItem(storageKey, JSON.stringify({ css: parts.map(counterpartRule).join('\n'), motion, url: to }))
  } catch {
    /* Without storage, the next page decides alone when this module is ready in time. */
  }

  settle(viewTransition)
})

// The new page: decide again from the Navigation API, which knows where the visit came from.
window.addEventListener('pagereveal', event => {
  const { viewTransition } = event

  // The hand-over is for this first frame only. The layout's head has usually taken it already; a page
  // restored from the back-forward cache never runs its head again.
  try {
    sessionStorage.removeItem(storageKey)
  } catch {
    /* Nothing was stored. */
  }

  if (!viewTransition) {
    reset()

    return
  }

  const activation = 'navigation' in window ? window.navigation.activation : null
  const from = activation?.from?.url

  // Without the Navigation API, the move the previous page handed over stands.
  if (activation && from) {
    const pairPath = pathOf(from)

    reset()

    root.dataset.uiRouteMotion = resolveMotion(activation, from, window.location.href)

    if (pairPath !== undefined) nameParts(findSharedParts(pairPath))
  }

  settle(viewTransition)
})

// The browser holds pointer input while a page transition plays; a tap or key press finishes it at once.
const finishTransition = (): void => {
  document.activeViewTransition?.skipTransition()
}

window.addEventListener('pointerdown', finishTransition, { capture: true, passive: true })

window.addEventListener('keydown', finishTransition, { capture: true, passive: true })

// Loaded after the first frame: clear the hand-over once the transition it decorates has finished.
if (root.dataset.uiRouteMotion !== undefined || document.getElementById(styleId)) {
  const current = moves

  requestAnimationFrame(() => {
    requestAnimationFrame(() => {
      const running = document.getAnimations().filter(isTransitionAnimation)

      Promise.allSettled(running.map(animation => animation.finished))
        .finally(() => {
          if (current === moves) reset()
        })
        .catch(() => undefined)
    })
  })
}
