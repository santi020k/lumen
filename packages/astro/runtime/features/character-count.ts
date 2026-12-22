import {
  createLumenCharacterCountController,
  type LumenCharacterCountController,
  type LumenCharacterCountControllerOptions
} from '@santi020k/lumen-core'

import { queryScope } from '../scope.js'

const controllers = new Map<HTMLElement, LumenCharacterCountController>()

/** Reads the options the CharacterCount component serialized; the core controller validates them. */
const readOptions = (root: HTMLElement): LumenCharacterCountControllerOptions => ({
  announceAt: root.dataset.uiCharacterCountAnnounceAt,
  controlId: root.dataset.uiCharacterCountControl,
  locale: root.dataset.uiCharacterCountLocale,
  max: root.dataset.uiCharacterCountMax,
  overLabel: root.dataset.uiCharacterCountOverLabel,
  remainingLabel: root.dataset.uiCharacterCountRemainingLabel
})

/** Binds rendered CharacterCount markup to its control; React and Elements own their own instances. */
export const initCharacterCounts = (scope: ParentNode): void => {
  for (const [root, controller] of controllers) {
    if (root.isConnected) continue

    controller.destroy()

    controllers.delete(root)
  }

  for (const root of queryScope(scope, '[data-ui-character-count]')) {
    if (controllers.has(root) || root.closest('[data-ui-owner], lumen-character-count')) continue

    controllers.set(root, createLumenCharacterCountController(root, readOptions(root)))
  }
}

export const cleanupCharacterCounts = (): void => {
  for (const controller of controllers.values()) controller.destroy()

  controllers.clear()
}

export const runtimeController = { init: initCharacterCounts, cleanup: cleanupCharacterCounts }
