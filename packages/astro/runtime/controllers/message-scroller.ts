import { createLumenMessageScrollerController, type LumenMessageScrollerController } from '@santi020k/lumen-core'

import { queryScope } from '../scope.js'

const enhanced = new Map<HTMLElement, LumenMessageScrollerController>()

const cleanupMessageFeeds = (): void => {
  for (const controller of enhanced.values()) controller.destroy()

  enhanced.clear()
}

const initMessageFeeds = (scope: ParentNode): void => {
  for (const [root, controller] of enhanced) {
    if (!root.isConnected) {
      controller.destroy()

      enhanced.delete(root)
    }
  }

  for (const root of queryScope(scope, '[data-ui-message-scroller]')) {
    if (enhanced.has(root)) continue

    enhanced.set(
      root,
      createLumenMessageScrollerController(root, { threshold: Number(root.getAttribute('scroll-threshold') ?? 32) })
    )
  }
}

export const runtimeController = { init: initMessageFeeds, cleanup: cleanupMessageFeeds }
