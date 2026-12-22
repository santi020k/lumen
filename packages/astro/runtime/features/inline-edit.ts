import { createLumenInlineEditController, type LumenInlineEditController } from '@santi020k/lumen-core'

import { queryScope } from '../scope.js'

const controllers = new Map<HTMLElement, LumenInlineEditController>()

/** Enhance rendered InlineEdit markup; React, Elements, and roots marked `data-ui-owner` own their instances. */
export const initInlineEdits = (scope: ParentNode): void => {
  for (const [root, controller] of controllers) {
    if (root.isConnected) continue

    controller.destroy()

    controllers.delete(root)
  }

  for (const root of queryScope(scope, '[data-ui-inline-edit]')) {
    if (controllers.has(root) || root.closest('[data-ui-owner], lumen-inline-edit')) continue

    controllers.set(root, createLumenInlineEditController(root))
  }
}

export const cleanupInlineEdits = (): void => {
  for (const controller of controllers.values()) controller.destroy()

  controllers.clear()
}

export const runtimeController = { init: initInlineEdits, cleanup: cleanupInlineEdits }
