import { createLumenSecretValueController } from '@santi020k/lumen-core'

import { queryScope } from '../scope.js'

const enhanced = new WeakSet<HTMLElement>()

export const initSecretValues = (scope: ParentNode): void => {
  for (const root of queryScope(scope, '[data-ui-secret-value]')) {
    // Elements and React own their instances; the Astro runtime enhances authored markup only.
    if (enhanced.has(root) || root.closest('[data-ui-owner], lumen-secret-value')) continue

    createLumenSecretValueController(root)

    // Rendered markup hides the actions until enhancement, because they do nothing without script.
    const actions = Array.from(root.querySelectorAll<HTMLElement>('[data-slot="secret-value-actions"]'))
      .find(element => element.closest('[data-ui-secret-value]') === root)

    if (actions) actions.hidden = false

    enhanced.add(root)
  }
}
