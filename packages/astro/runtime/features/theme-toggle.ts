import {
  commitLumenTheme,
  isLumenDarkTheme,
  lumenThemeChangeEventName,
  normalizeLumenThemeTransition,
  observeLumenRootTheme,
  type ResolvedLumenThemeToggleOptions,
  readLumenRootTheme,
  resolveLumenNextTheme,
  resolveLumenThemeToggleOptions,
  restoreLumenStoredTheme,
  runLumenThemeDots
} from '@santi020k/lumen-core'

import { queryScope } from '../scope.js'

const selector = '[data-ui-theme-toggle]'
const transitionDurationMs = 580
const transitionFallbackDelayMs = 750
const transitionZIndex = 99999
const animatingControls = new WeakSet<HTMLButtonElement>()
// Each document root is watched once, however often the runtime initializes, such as after page swaps.
const observedRoots = new WeakSet<HTMLElement>()

const readOptions = (control: HTMLElement): ResolvedLumenThemeToggleOptions =>
  resolveLumenThemeToggleOptions({
    darkTheme: control.dataset.darkTheme,
    lightTheme: control.dataset.lightTheme,
    storageKey: control.dataset.storageKey,
    system: control.hasAttribute('data-system')
  })

/** Reflects the root theme on every toggle in the document, whichever adapter or script set it. */
const syncControls = (root: HTMLElement): void => {
  for (const control of root.ownerDocument.querySelectorAll<HTMLElement>(selector)) {
    const { darkTheme, lightTheme } = readOptions(control)
    const theme = readLumenRootTheme(root, darkTheme)

    control.setAttribute('aria-pressed', String(isLumenDarkTheme(theme, darkTheme)))

    control.dataset.uiTheme = theme ?? lightTheme
  }
}

const observeRoot = (root: HTMLElement): void => {
  if (observedRoots.has(root)) return

  observedRoots.add(root)

  // Any script can change the root, so mutations are the source of truth for the pressed state.
  observeLumenRootTheme(root, () => {
    syncControls(root)
  })

  // A toggle from any adapter announces its change; syncing in the capture phase updates the pressed
  // state before listeners run, rather than after the observer's microtask.
  root.ownerDocument.addEventListener(
    lumenThemeChangeEventName,
    () => {
      syncControls(root)
    },
    { capture: true }
  )
}

const transition = (
  control: HTMLButtonElement,
  root: HTMLElement,
  theme: string,
  options: ResolvedLumenThemeToggleOptions
): void => {
  const kind = normalizeLumenThemeTransition(control.dataset.transition)

  if (kind === 'dots') {
    runLumenThemeDots(control, source => {
      commitLumenTheme(root, theme, { ...options, source })
    })

    return
  }

  const commit = (): void => {
    commitLumenTheme(root, theme, { ...options, source: control })
  }

  const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches
  const isTouchDevice = window.matchMedia('(hover: none) and (pointer: coarse)').matches

  if (prefersReducedMotion || isTouchDevice || kind === 'none') {
    commit()

    return
  }

  animatingControls.add(control)

  control.dataset.uiThemeAnimating = 'true'

  const rect = control.getBoundingClientRect()
  const originX = Math.round(rect.left + rect.width / 2)
  const originY = Math.round(rect.top + rect.height / 2)

  const maximumRadius = Math.hypot(
    Math.max(originX, window.innerWidth - originX),
    Math.max(originY, window.innerHeight - originY)
  )

  const overlay = document.createElement('div')
  // The overlay keeps the current page color while the new theme is revealed beneath it.
  const backgroundColor = getComputedStyle(document.body).backgroundColor

  overlay.dataset.uiThemeTransition = ''

  overlay.setAttribute('aria-hidden', 'true')

  Object.assign(overlay.style, {
    position: 'fixed',
    inset: '0',
    zIndex: String(transitionZIndex),
    pointerEvents: 'none',
    backgroundColor,
    clipPath: `circle(${maximumRadius}px at ${originX}px ${originY}px)`,
    willChange: 'clip-path'
  })

  document.body.appendChild(overlay)

  commit()

  requestAnimationFrame(() => {
    requestAnimationFrame(() => {
      overlay.style.transition = `clip-path ${transitionDurationMs}ms cubic-bezier(0.4, 0, 0.2, 1)`

      overlay.style.clipPath = `circle(0 at ${originX}px ${originY}px)`

      const complete = (): void => {
        overlay.remove()

        animatingControls.delete(control)

        delete control.dataset.uiThemeAnimating
      }

      overlay.addEventListener('transitionend', complete, { once: true })

      window.setTimeout(complete, transitionFallbackDelayMs)
    })
  })
}

const bindControl = (control: HTMLButtonElement, root: HTMLElement): void => {
  if (control.dataset.uiBound === 'true') return

  control.dataset.uiBound = 'true'

  // A controlled toggle leaves the theme to its owner. An uncontrolled one only puts a saved choice
  // back, so the theme the page rendered with is never replaced by a default.
  if (!control.hasAttribute('data-ui-controlled')) restoreLumenStoredTheme(root, readOptions(control))

  control.addEventListener('click', () => {
    if (control.hasAttribute('data-ui-controlled') || animatingControls.has(control)) return

    const options = readOptions(control)
    const nextTheme = resolveLumenNextTheme(readLumenRootTheme(root, options.darkTheme), options)

    // Matching light and dark themes leave nothing to switch, so skip the reveal as well.
    if (root.dataset.theme === nextTheme) return

    transition(control, root, nextTheme, options)
  })
}

export const initThemeToggles = (scope: ParentNode): void => {
  const controls = queryScope(scope, selector, 'button')

  if (controls.length === 0) return

  const root = document.documentElement

  for (const control of controls) bindControl(control, root)

  observeRoot(root)

  syncControls(root)
}
