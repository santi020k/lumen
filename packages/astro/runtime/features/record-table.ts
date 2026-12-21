import { bindLumenRecordTable } from '@santi020k/lumen-core'

import { queryScope } from '../scope.js'

const cleanups = new Map<HTMLElement, () => void>()

/** Apply table roles and column labels to `Table layout="records"` wrappers. */
export const initRecordTables = (scope: ParentNode): void => {
  for (const [root, cleanup] of cleanups) {
    if (root.isConnected) continue

    cleanup()

    cleanups.delete(root)
  }

  for (const root of queryScope(scope, '[data-ui-record-table]')) {
    if (cleanups.has(root) || root.closest('[data-ui-owner]')) continue

    cleanups.set(root, bindLumenRecordTable(root))
  }
}

export const cleanupRecordTables = (): void => {
  for (const cleanup of cleanups.values()) cleanup()

  cleanups.clear()
}

export const runtimeController = { init: initRecordTables, cleanup: cleanupRecordTables }
