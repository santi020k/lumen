import {
  commitLumenMotionPause,
  isLumenMotionPaused,
  observeLumenMotionPause,
  restoreLumenMotionPause
} from '@santi020k/lumen-core'

import { queryScope } from '../scope.js'

const selector = '[data-ui-motion-toggle]'
const boundControls = new Map<HTMLElement, AbortController>()
const observedRoots = new Map<HTMLElement, () => void>()

const syncControls = (root: HTMLElement): void => {
  const paused = String(isLumenMotionPaused(root))

  for (const control of root.ownerDocument.querySelectorAll(selector)) control.setAttribute('aria-pressed', paused)
}

const init = (scope: ParentNode): void => {
  for (const [control, abort] of boundControls) {
    if (control.isConnected) continue

    abort.abort()

    boundControls.delete(control)
  }

  for (const control of queryScope(scope, selector)) {
    const root = control.ownerDocument.documentElement

    // A page swap replaces the root's attributes, so every run puts the saved pause back.
    restoreLumenMotionPause(root, { storageKey: control.dataset.storageKey })

    syncControls(root)

    // The root is the source of truth, so toggles from every adapter agree.
    if (!observedRoots.has(root))
      observedRoots.set(
        root,
        observeLumenMotionPause(root, () => {
          syncControls(root)
        })
      )

    if (boundControls.has(control)) continue

    const abort = new AbortController()

    boundControls.set(control, abort)

    control.addEventListener(
      'click',
      event => {
        if (event.defaultPrevented) return

        commitLumenMotionPause(root, !isLumenMotionPaused(root), {
          source: control,
          storageKey: control.dataset.storageKey
        })
      },
      { signal: abort.signal }
    )
  }
}

const cleanup = (): void => {
  for (const abort of boundControls.values()) abort.abort()

  boundControls.clear()

  for (const stop of observedRoots.values()) stop()

  observedRoots.clear()
}

export const runtimeController = { cleanup, init }
