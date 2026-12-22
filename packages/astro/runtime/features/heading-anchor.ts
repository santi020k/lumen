import { enhanceLumenHeadingAnchor } from '@santi020k/lumen-core'

import { queryScope } from '../scope.js'

const cleanups = new Map<HTMLElement, () => void>()

/** Reveal HeadingAnchor copy buttons; CopyButton's own runtime feature performs the copy. */
export const initHeadingAnchors = (scope: ParentNode): void => {
  for (const [root, cleanup] of cleanups) {
    if (root.isConnected) continue

    cleanup()

    cleanups.delete(root)
  }

  for (const root of queryScope(scope, '[data-ui-heading-anchor]')) {
    if (cleanups.has(root) || root.closest('[data-ui-owner], lumen-heading-anchor')) continue

    cleanups.set(root, enhanceLumenHeadingAnchor(root))
  }
}

export const cleanupHeadingAnchors = (): void => {
  for (const cleanup of cleanups.values()) cleanup()

  cleanups.clear()
}

export const runtimeController = { init: initHeadingAnchors, cleanup: cleanupHeadingAnchors }
