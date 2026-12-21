import { createLumenSwipeCardController, type LumenSwipeCardController } from '@santi020k/lumen-core'

import { queryScope } from '../scope.js'

const controllers = new Map<HTMLElement, LumenSwipeCardController>()

/** Enhance rendered SwipeCard markup; React and Elements own their own instances. */
export const initSwipeCards = (scope: ParentNode): void => {
  for (const [root, controller] of controllers) {
    if (root.isConnected) continue

    controller.destroy()

    controllers.delete(root)
  }

  for (const root of queryScope(scope, '[data-ui-swipe-card]')) {
    if (controllers.has(root) || root.closest('[data-ui-owner], lumen-swipe-card')) continue

    controllers.set(root, createLumenSwipeCardController(root))
  }
}

export const cleanupSwipeCards = (): void => {
  for (const controller of controllers.values()) controller.destroy()

  controllers.clear()
}

export const runtimeController = { init: initSwipeCards, cleanup: cleanupSwipeCards }
