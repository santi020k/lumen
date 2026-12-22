import { createLumenReorderableListController, type LumenReorderableListController } from '@santi020k/lumen-core'

import { queryScope } from '../scope.js'

const controllers = new Map<HTMLElement, LumenReorderableListController>()

/** Enhance rendered ReorderableList markup; React and Elements own their own instances. */
export const initReorderableLists = (scope: ParentNode): void => {
  for (const [root, controller] of controllers) {
    if (root.isConnected) continue

    controller.destroy()

    controllers.delete(root)
  }

  for (const root of queryScope(scope, '[data-ui-reorderable-list]')) {
    if (controllers.has(root) || root.closest('[data-ui-owner], lumen-reorderable-list')) continue

    controllers.set(root, createLumenReorderableListController(root))
  }
}

export const cleanupReorderableLists = (): void => {
  for (const controller of controllers.values()) controller.destroy()

  controllers.clear()
}

export const runtimeController = { init: initReorderableLists, cleanup: cleanupReorderableLists }
