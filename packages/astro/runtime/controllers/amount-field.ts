import { createLumenAmountFieldController, type LumenAmountFieldController } from '@santi020k/lumen-core'

import { reportLumenRuntimeError } from '../report-error.js'
import { queryScope } from '../scope.js'

const enhanced = new Map<HTMLElement, LumenAmountFieldController>()

export const cleanupAmountFields = (): void => {
  for (const controller of enhanced.values()) controller.destroy()

  enhanced.clear()
}

/**
 * Enhances each amount field independently. A field with invalid configuration, such as a `min`
 * that is not a complete ASCII decimal string, is reported through `ui:runtime-error` and `reportError` and left without
 * enhancement so later fields still enhance.
 */
export const initAmountFields = (scope: ParentNode): void => {
  for (const [root, controller] of enhanced) {
    if (!root.isConnected) {
      controller.destroy()

      enhanced.delete(root)
    }
  }

  for (const root of queryScope(scope, '[data-ui-amount-field]')) {
    try {
      const controller = enhanced.get(root)

      if (controller) controller.refresh()
      else enhanced.set(root, createLumenAmountFieldController(root))
    } catch (error) {
      reportLumenRuntimeError(error, root.ownerDocument)
    }
  }
}
