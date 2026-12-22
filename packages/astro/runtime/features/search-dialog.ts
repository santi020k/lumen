import {
  createLumenSearchDialogController,
  type LumenSearchDialogController,
  syncLumenSearchDialogTrigger
} from '@santi020k/lumen-core'

import { queryScope } from '../scope.js'

const controllers = new Map<HTMLElement, LumenSearchDialogController>()

/**
 * Enhance rendered SearchDialog markup and the trigger links that point to it. Results come from
 * `bindLumenSearchDialog`; React and Elements own their own instances.
 */
export const initSearchDialogs = (scope: ParentNode): void => {
  for (const [dialog, controller] of controllers) {
    if (dialog.isConnected) continue

    controller.destroy()

    controllers.delete(dialog)
  }

  for (const dialog of queryScope(scope, 'dialog[data-ui-search-dialog], [data-ui-search-dialog][data-inline]')) {
    if (controllers.has(dialog) || dialog.closest('[data-ui-owner], lumen-search-dialog')) continue

    controllers.set(dialog, createLumenSearchDialogController(dialog))
  }

  // A trigger rendered after its dialog, such as in a swapped header, picks up the enhanced state.
  for (const trigger of queryScope(scope, '[data-ui-search-dialog-trigger]')) {
    if (!trigger.closest('[data-ui-owner], lumen-search-dialog-trigger')) syncLumenSearchDialogTrigger(trigger)
  }
}

export const cleanupSearchDialogs = (): void => {
  for (const controller of controllers.values()) controller.destroy()

  controllers.clear()
}

export const runtimeController = { init: initSearchDialogs, cleanup: cleanupSearchDialogs }
