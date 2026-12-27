import { isLumenMotionPaused, lumenMotionChangeEventName, resolveLumenRouteMove } from '@santi020k/lumen-core'

/*
 * Route motion for the starter's native cross-document view transitions. `route-motion.css` opts every page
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
 * The incoming hand-over's shared names remain authoritative until capture finishes, even before scroll
 * restoration or scroll-reveal visibility has settled.
 *
 * In the Dots theme the hand-over also carries the old page's word (`from`). The layout stamps a
 * `DotPageTransition` that redraws it as the new page's word above the moving content, then this module
 * clears it. A `MotionToggle` pause (`data-ui-motion="reduce"`) skips every page transition, as the
 * system reduced-motion preference does.
 */

const root = document.documentElement
/** Session storage key of the hand-over, `{ url, motion, css }`; the layout's head reads and removes it. */
const storageKey = 'lumen-starter-route-motion'
/** `id` of the `<style>` element the layout's head adds for the hand-over's `css`. */
const styleId = 'starter-route-motion'
const sectionSelector = '.starter-header [data-slot="site-header-nav"] a[href]'
const groupSelector = '[data-starter-motion-key][data-starter-motion-pair]'
const named = new Set<HTMLElement>()
const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)')
/** Matches the arrival animation in `dots-shell.css`; the word clears once it has assembled and faded. */
const dotRouteDuration = 1600
let activeTransition: ViewTransition | undefined
let moves = 0
let swapped = false

/** The system preference or a `MotionToggle` pause on this page. */
const isMotionOff = (): boolean => reducedMotion.matches || isLumenMotionPaused(root)

/** Removes the Dots arrival word, if the layout stamped one. */
const clearDotRoute = (): void => {
  delete root.dataset.starterDotRoute

  for (const element of document.querySelectorAll('body > .starter-dot-route')) element.remove()
}

/** The current page's word for the next page to start from, only while the Dots theme is active. */
const readDotRouteLabel = (): string | undefined => {
  if (root.dataset.lumenPreset !== 'dots') return undefined

  const template = document.getElementById('starter-dot-route-template')
  const source = template instanceof HTMLTemplateElement ? template.content : document
  const label = source.querySelector<HTMLElement>('[data-starter-route-label]')?.dataset.starterRouteLabel

  return label || undefined
}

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
  const { bottom, height, left, right, top, width } = element.getBoundingClientRect()
  const inView =
    width > 0 && height > 0 && bottom > 0 && top < window.innerHeight && right > 0 && left < window.innerWidth

  if (!inView) return false

  if (typeof element.checkVisibility === 'function') {
    return element.checkVisibility({ opacityProperty: true, visibilityProperty: true })
  }

  const style = getComputedStyle(element)

  return style.visibility === 'visible' && style.opacity !== '0'
}

const isTransitionAnimation = ({ effect }: Animation): boolean =>
  effect instanceof KeyframeEffect && (effect.pseudoElement?.startsWith('::view-transition') ?? false)

const reset = (): void => {
  moves += 1
  activeTransition = undefined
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

/** Only the outgoing page filters by visibility; incoming scroll restoration may still be pending. */
const findSharedParts = (pairPath: string, outgoing: boolean): SharedPart[] => {
  const group = [...document.querySelectorAll<HTMLElement>(groupSelector)].find(
    candidate => pathOf(candidate.dataset.starterMotionPair ?? '') === pairPath
  )
  const key = group?.dataset.starterMotionKey

  if (!group || !key) return []

  const parts = new Map<string, SharedPart>()

  for (const element of group.querySelectorAll<HTMLElement>('[data-starter-motion-part]')) {
    const part = element.dataset.starterMotionPart ?? ''
    const name = `starter-motion-${toIdent(key)}-${toIdent(part)}`

    if (part && !parts.has(name) && (!outgoing || isOnScreen(element))) parts.set(name, { element, key, name, part })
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

/** The layout consumes this on a fresh document; BFCache restores must consume it here instead. */
const readHandover = (): void => {
  try {
    const move: unknown = JSON.parse(sessionStorage.getItem(storageKey) ?? 'null')

    sessionStorage.removeItem(storageKey)

    if (
      typeof move !== 'object' ||
      move === null ||
      !('url' in move) ||
      move.url !== window.location.href ||
      !('motion' in move) ||
      typeof move.motion !== 'string'
    ) {
      return
    }

    root.dataset.uiRouteMotion = move.motion

    if ('css' in move && typeof move.css === 'string' && move.css !== '' && !document.getElementById(styleId)) {
      const style = document.createElement('style')

      style.id = styleId
      style.textContent = move.css
      document.head.append(style)
    }
  } catch {
    /* Storage may be unavailable; the Navigation API or CSS cross-fade is enough. */
  }
}

const clearHandover = (): void => {
  try {
    sessionStorage.removeItem(storageKey)
  } catch {
    /* Storage is optional. */
  }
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

  activeTransition = transition

  transition.finished
    .finally(() => {
      if (current === moves) reset()
    })
    .catch(() => undefined)
}

// The old page: name its half of the pair before the browser captures it, and hand the move over.
window.addEventListener('pageswap', event => {
  reset()
  clearHandover()
  // A page restored from the back-forward cache must not replay its old arrival word.
  clearDotRoute()
  swapped = true

  const { activation, viewTransition } = event
  const to = activation?.entry.url

  if (isMotionOff()) {
    viewTransition?.skipTransition()

    return
  }

  if (!viewTransition || !activation || !to) return

  const pairPath = pathOf(to)
  const parts = pairPath === undefined ? [] : findSharedParts(pairPath, true)
  const motion = resolveMotion(activation, window.location.href, to)
  const from = readDotRouteLabel()

  root.dataset.uiRouteMotion = motion
  nameParts(parts)

  try {
    sessionStorage.setItem(
      storageKey,
      JSON.stringify({ css: parts.map(counterpartRule).join('\n'), from, motion, url: to })
    )
  } catch {
    /* Without storage, the next page decides alone when this module is ready in time. */
  }

  settle(viewTransition)
})

// The new page: decide again from the Navigation API, which knows where the visit came from.
window.addEventListener('pagereveal', event => {
  const { viewTransition } = event

  // A frozen page can retain its outgoing marks; its head does not rerun on a BFCache restore.
  if (swapped) {
    reset()
    swapped = false
  }

  if (!viewTransition || isMotionOff()) {
    clearHandover()
    reset()
    if (isMotionOff()) clearDotRoute()
    viewTransition?.skipTransition()

    return
  }

  readHandover()

  const hasHandover = root.dataset.uiRouteMotion !== undefined || document.getElementById(styleId) !== null
  const activation = window.navigation?.activation
  const from = activation?.from?.url

  // Keep the pre-paint hand-over intact. Recomputing visibility here can drop a matching cover/title
  // before the incoming snapshot, especially with history scroll restoration and scroll reveals.
  if (activation && from) {
    root.dataset.uiRouteMotion ??= resolveMotion(activation, from, window.location.href)

    if (!hasHandover) {
      const pairPath = pathOf(from)

      if (pairPath !== undefined) nameParts(findSharedParts(pairPath, false))
    }
  }

  settle(viewTransition)
})

// The browser holds pointer input while a page transition plays; a tap or key press finishes it at once.
const finishTransition = (): void => {
  const transition = document.activeViewTransition ?? activeTransition

  transition?.skipTransition()
  clearDotRoute()
}

window.addEventListener('pointerdown', finishTransition, { capture: true, passive: true })

window.addEventListener('keydown', finishTransition, { capture: true, passive: true })

const respectReducedMotion = (): void => {
  if (!isMotionOff()) return

  finishTransition()
  clearHandover()
  reset()
}

reducedMotion.addEventListener('change', respectReducedMotion)
window.addEventListener(lumenMotionChangeEventName, respectReducedMotion)
respectReducedMotion()

// The arrival word also fades out in CSS; remove it afterwards, timed from the navigation's start.
if (root.dataset.starterDotRoute !== undefined) {
  window.setTimeout(clearDotRoute, Math.max(0, dotRouteDuration - performance.now()))
}

// Loaded after the first frame: prefer the transition's lifecycle over an animation-only estimate.
if (document.activeViewTransition) {
  settle(document.activeViewTransition)
} else if (root.dataset.uiRouteMotion !== undefined || document.getElementById(styleId)) {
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
