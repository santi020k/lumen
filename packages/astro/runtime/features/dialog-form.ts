import { createLumenDialogFormController, type LumenDialogFormController } from '@santi020k/lumen-core'

import { queryScope } from '../scope.js'

const controllers = new Map<HTMLFormElement, LumenDialogFormController>()

/** Enhance rendered DialogForm markup; React and Elements own their own instances. */
export const initDialogForms = (scope: ParentNode): void => {
  for (const [form, controller] of controllers) {
    if (form.isConnected) continue

    controller.destroy()

    controllers.delete(form)
  }

  for (const form of queryScope(scope, 'form[data-ui-dialog-form]', 'form')) {
    if (controllers.has(form) || form.closest('[data-ui-owner], lumen-dialog-form')) continue

    controllers.set(form, createLumenDialogFormController(form))
  }
}

export const cleanupDialogForms = (): void => {
  for (const controller of controllers.values()) controller.destroy()

  controllers.clear()
}

export const runtimeController = { init: initDialogForms, cleanup: cleanupDialogForms }
