import {
  bindLumenApprovalCard,
  bindLumenMessageActions,
  bindLumenPromptSuggestions,
  bindLumenReasoning,
  createLumenPromptComposerController
} from '@santi020k/lumen-core/ai-surfaces'

import { createRootBindingController } from './root-bindings.js'

export const aiSurfaceSelector =
  '[data-ui-prompt-composer], [data-ui-approval-card], [data-ui-reasoning], [data-ui-message-actions], [data-ui-prompt-suggestions]'

const bind = (root: HTMLElement): (() => void) => {
  if (root.hasAttribute('data-ui-approval-card')) return bindLumenApprovalCard(root)

  if (root.hasAttribute('data-ui-reasoning')) return bindLumenReasoning(root)

  if (root.hasAttribute('data-ui-message-actions')) return bindLumenMessageActions(root)

  if (root.hasAttribute('data-ui-prompt-suggestions')) return bindLumenPromptSuggestions(root)

  const composer = createLumenPromptComposerController(root)

  return () => {
    composer.destroy()
  }
}

const controller = createRootBindingController(aiSurfaceSelector, bind)

export const initAiSurfaceControllers = controller.init
export const clearAiSurfaceControllers = controller.clear
