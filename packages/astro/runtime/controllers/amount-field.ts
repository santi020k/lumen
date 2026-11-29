import { createLumenAmountFieldController, type LumenAmountFieldController } from '@santi020k/lumen-core'

import { queryScope } from '../scope.js'

const enhanced = new WeakMap<HTMLElement, LumenAmountFieldController>()

/**
 * Enhances each amount field independently. A field with invalid configuration, such as a `min`
 * that is not a complete ASCII decimal string, is reported with `reportError` and left without
 * enhancement so later fields still enhance.
 */
export const initAmountFields = (scope: ParentNode): void => {
  for (const root of queryScope(scope, '[data-ui-amount-field]')) {
    try {
      const controller = enhanced.get(root)

      if (controller) controller.refresh()
      else enhanced.set(root, createLumenAmountFieldController(root))
    } catch (error) {
      root.ownerDocument.defaultView?.reportError(error)
    }
  }
}
