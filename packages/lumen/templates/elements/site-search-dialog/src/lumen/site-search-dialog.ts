import '@santi020k/lumen-elements/styles/components/search-dialog.css'
import '@santi020k/lumen-elements/styles/components/search-dialog-trigger.css'
import './site-search-dialog.css'

import {
  defineLumenSearchDialog,
  defineLumenSearchDialogTrigger,
  LumenSearchDialogElement,
  type LumenSearchProvider,
  type LumenSearchResult
} from '@santi020k/lumen-elements/components/search-dialog'

defineLumenSearchDialog()

defineLumenSearchDialogTrigger()

export type SiteSearchResult = LumenSearchResult

/** Receives the trimmed query and an AbortSignal that a newer query aborts. */
export type SiteSearchProvider = LumenSearchProvider

/**
 * Supplies results to the `lumen-search-dialog` with `id`. Call it again after replacing the
 * markup. Returns false when no search dialog with that id is on the page.
 */
export const setSiteSearchProvider = (id: string, provider: SiteSearchProvider): boolean => {
  const dialog = document.getElementById(id)

  if (!(dialog instanceof LumenSearchDialogElement)) return false

  dialog.search = provider

  return true
}
