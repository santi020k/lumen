import { createLumenSiteHeaderController, type LumenSiteHeaderController } from '@santi020k/lumen-core'

import { queryScope } from '../scope.js'

const controllers = new Map<HTMLElement, LumenSiteHeaderController>()

/** Enhance rendered SiteHeader markup; React and Elements own their own instances. */
export const initSiteHeaders = (scope: ParentNode): void => {
  for (const [root, controller] of controllers) {
    if (root.isConnected) continue

    controller.destroy()

    controllers.delete(root)
  }

  for (const root of queryScope(scope, '[data-ui-site-header]')) {
    if (controllers.has(root) || root.closest('[data-ui-owner], lumen-site-header')) continue

    controllers.set(root, createLumenSiteHeaderController(root))
  }
}

export const cleanupSiteHeaders = (): void => {
  for (const controller of controllers.values()) controller.destroy()

  controllers.clear()
}

export const runtimeController = { init: initSiteHeaders, cleanup: cleanupSiteHeaders }
