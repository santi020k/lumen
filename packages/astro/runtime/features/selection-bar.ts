import { createLumenSelectionBarController, type LumenSelectionBarController } from '@santi020k/lumen-core'

import { queryScope } from '../scope.js'

const controllers = new Map<HTMLElement, LumenSelectionBarController>()

/** Enhance rendered SelectionBar markup; React and Elements own their own instances. */
export const initSelectionBars = (scope: ParentNode): void => {
  for (const [root, controller] of controllers) {
    if (root.isConnected) continue

    controller.destroy()

    controllers.delete(root)
  }

  for (const root of queryScope(scope, '[data-ui-selection-bar]')) {
    if (controllers.has(root) || root.closest('[data-ui-owner], lumen-selection-bar')) continue

    controllers.set(root, createLumenSelectionBarController(root))
  }
}

export const cleanupSelectionBars = (): void => {
  for (const controller of controllers.values()) controller.destroy()

  controllers.clear()
}

export const runtimeController = { init: initSelectionBars, cleanup: cleanupSelectionBars }
