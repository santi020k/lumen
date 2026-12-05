'use client'

import { createContext } from 'react'

/**
 * Defaults a DataTableView gives the Table or DataTable its render callback returns. An explicit
 * prop on that table still wins.
 */
export interface DataTableViewTableDefaults {
  /** The view announces its own empty status, so a DataTable inside it skips its empty row. */
  emptyRow: boolean
  stickyHeader: boolean
}

export const DataTableViewTableContext = createContext<DataTableViewTableDefaults | undefined>(undefined)
