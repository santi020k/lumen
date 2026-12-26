import { createLumenTransferController } from '@santi020k/lumen-core'

import { queryScope, transferScope } from '../scope.js'

export const initTransfers = (scope: ParentNode): void => {
  for (const root of queryScope(scope, transferScope.selector)) {
    if (root.dataset.uiBound === 'true') continue

    root.dataset.uiBound = 'true'

    createLumenTransferController(root)
  }
}
