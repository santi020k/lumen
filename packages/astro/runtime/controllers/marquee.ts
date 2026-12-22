import { bindLumenMarqueeVelocity, normalizeLumenMarqueeVelocity } from '@santi020k/lumen-core'

import { queryScope } from '../scope.js'

const velocityCleanups = new Map<HTMLElement, () => void>()

/**
 * Binds `velocity` on every Astro Marquee in scope once, and releases bands that left the document.
 * The Astro-only hook keeps React and Elements bands, which bind themselves, out of this runtime.
 */
const initMarqueeVelocity = (scope: ParentNode): void => {
  for (const [root, cleanup] of velocityCleanups) {
    if (!root.isConnected) {
      cleanup()

      velocityCleanups.delete(root)
    }
  }

  for (const root of queryScope(scope, '[data-ui-marquee-velocity]')) {
    if (velocityCleanups.has(root)) continue

    velocityCleanups.set(root, bindLumenMarqueeVelocity(root, normalizeLumenMarqueeVelocity(root.dataset.velocity)))
  }
}

const cleanupMarqueeVelocity = (): void => {
  for (const cleanup of velocityCleanups.values()) cleanup()

  velocityCleanups.clear()
}

export const runtimeController = { init: initMarqueeVelocity, cleanup: cleanupMarqueeVelocity }
