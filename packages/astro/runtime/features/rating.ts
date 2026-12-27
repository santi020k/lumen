import { createLumenRatingController } from '@santi020k/lumen-core'

import { queryScope, ratingScope } from '../scope.js'

export const initRatings = (scope: ParentNode): void => {
  for (const root of queryScope(scope, ratingScope.selector)) {
    // Astro renders the `lumen-rating` tag, so the element takes over on pages that load Lumen Elements.
    if (root.dataset.uiBound === 'true' || globalThis.customElements.get(root.localName)) continue

    root.dataset.uiBound = 'true'

    createLumenRatingController(root)
  }
}
