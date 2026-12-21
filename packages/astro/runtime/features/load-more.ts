import { createLumenLoadMoreController, type LumenLoadMoreController } from '@santi020k/lumen-core'

import { queryScope } from '../scope.js'

const controllers = new Map<HTMLElement, LumenLoadMoreController>()

/** Enhance rendered LoadMore markup; React and Elements own their own instances. */
export const initLoadMore = (scope: ParentNode): void => {
  for (const [root, controller] of controllers) {
    if (root.isConnected) continue

    controller.destroy()

    controllers.delete(root)
  }

  for (const root of queryScope(scope, '[data-ui-load-more]')) {
    if (controllers.has(root) || root.closest('[data-ui-owner], lumen-load-more')) continue

    controllers.set(root, createLumenLoadMoreController(root))
  }
}

export const cleanupLoadMore = (): void => {
  for (const controller of controllers.values()) controller.destroy()

  controllers.clear()
}

export const runtimeController = { init: initLoadMore, cleanup: cleanupLoadMore }
