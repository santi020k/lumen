import { bindLumenDots } from '@santi020k/lumen-core/dots'

import { queryScope } from '../scope.js'

const cleanups = new Map<HTMLElement, () => void>()

/**
 * Draws every Astro dot component in scope once and releases the ones that left the document. Only
 * Astro markup carries `data-ui-dots`; React and Elements bind their own roots.
 */
const init = (scope: ParentNode): void => {
  for (const [root, cleanup] of cleanups) {
    if (root.isConnected) continue

    cleanup()

    cleanups.delete(root)
  }

  for (const root of queryScope(scope, '[data-ui-dots]'))
    if (!cleanups.has(root)) cleanups.set(root, bindLumenDots(root))
}

const cleanup = (): void => {
  for (const release of cleanups.values()) release()

  cleanups.clear()
}

export const runtimeController = { cleanup, init }
