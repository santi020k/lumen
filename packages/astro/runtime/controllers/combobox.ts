import { createLumenComboboxController, type LumenComboboxController } from '@santi020k/lumen-core'

import { comboboxScope, queryScope } from '../scope.js'

interface BoundCombobox {
  controller: LumenComboboxController
  document: Document
  eventRoot: Node
}

const controllers = new Map<HTMLElement, BoundCombobox>()

export const closeCombobox = (root: HTMLElement): void => {
  controllers.get(root)?.controller.close()
}

export const clearComboboxes = (): void => {
  for (const [root, { controller }] of controllers) {
    controller.destroy({ preserveDOM: !root.matches(comboboxScope.selector) })
  }

  controllers.clear()
}

export const initComboboxes = (scope: ParentNode): void => {
  for (const [root, binding] of controllers) {
    const owned = root.matches(comboboxScope.selector)
    if (
      !root.isConnected ||
      !owned ||
      root.ownerDocument !== binding.document ||
      root.getRootNode() !== binding.eventRoot
    ) {
      binding.controller.destroy({ preserveDOM: !owned })

      controllers.delete(root)
    }
  }

  for (const root of queryScope(scope, comboboxScope.selector)) {
    if (!controllers.has(root)) {
      controllers.set(root, {
        controller: createLumenComboboxController(root),
        document: root.ownerDocument,
        eventRoot: root.getRootNode()
      })
    }
  }
}
