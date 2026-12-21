import { createLumenSidebarController, type LumenSidebarController } from '@santi020k/lumen-core'

import { queryScope } from '../scope.js'

const controllers = new Map<HTMLElement, LumenSidebarController>()

/** Enhance rendered collapsible Sidebar markup; React and Elements own their own instances. */
export const initSidebars = (scope: ParentNode): void => {
  for (const [root, controller] of controllers) {
    if (root.isConnected) continue

    controller.destroy()

    controllers.delete(root)
  }

  for (const root of queryScope(scope, '[data-ui-sidebar]')) {
    if (controllers.has(root) || root.closest('[data-ui-owner], lumen-sidebar')) continue

    controllers.set(root, createLumenSidebarController(root))
  }
}

export const cleanupSidebars = (): void => {
  for (const controller of controllers.values()) controller.destroy()

  controllers.clear()
}

export const runtimeController = { init: initSidebars, cleanup: cleanupSidebars }
