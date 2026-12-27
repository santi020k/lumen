import { bindLumenSeatMap } from '@santi020k/lumen-core'

import { queryScope } from '../scope.js'

const cleanups = new Map<HTMLElement, () => void>()

/** Binds every Astro seat map in scope once and releases the ones that left the document. */
const init = (scope: ParentNode): void => {
  for (const [root, cleanup] of cleanups) {
    if (root.isConnected) continue

    cleanup()

    cleanups.delete(root)
  }

  for (const root of queryScope(scope, '[data-ui-seat-map]')) {
    // React and Elements render the same markup and run their own maps.
    if (cleanups.has(root) || root.closest('[data-ui-owner], lumen-seat-map')) continue

    cleanups.set(root, bindLumenSeatMap(root))
  }
}

const cleanup = (): void => {
  for (const release of cleanups.values()) release()

  cleanups.clear()
}

export const runtimeController = { cleanup, init }
