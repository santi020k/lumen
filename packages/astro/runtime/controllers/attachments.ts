import { createLumenAttachmentPreviewController, type LumenAttachmentPreviewController } from '@santi020k/lumen-core'

import { queryScope } from '../scope.js'

const enhanced = new Map<HTMLElement, LumenAttachmentPreviewController>()

const cleanupAttachmentPreviewControllers = (): void => {
  for (const controller of enhanced.values()) controller.destroy()

  enhanced.clear()
}

const initAttachmentPreviewControllers = (scope: ParentNode): void => {
  for (const [root, controller] of enhanced) {
    if (!root.isConnected) {
      controller.destroy()

      enhanced.delete(root)
    }
  }

  for (const root of queryScope(scope, '[data-ui-attachment-preview]')) {
    if (enhanced.has(root)) continue

    enhanced.set(root, createLumenAttachmentPreviewController(root))
  }
}

export const runtimeController = {
  init: initAttachmentPreviewControllers,
  cleanup: cleanupAttachmentPreviewControllers
}
