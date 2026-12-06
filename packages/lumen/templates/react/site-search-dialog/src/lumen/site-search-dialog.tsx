'use client'

import '@santi020k/lumen-react/styles/components/search-dialog.css'
import '@santi020k/lumen-react/styles/components/search-dialog-trigger.css'
import './site-search-dialog.css'

import {
  type LumenSearchProvider,
  type LumenSearchResult,
  SearchDialog,
  type SearchDialogProps,
  SearchDialogTrigger
} from '@santi020k/lumen-react/components/search-dialog'

export type SiteSearchResult = LumenSearchResult

/** Receives the trimmed query and an AbortSignal that a newer query aborts. Keep it stable. */
export type SiteSearchProvider = LumenSearchProvider

export interface SiteSearchDialogProps {
  /** Dialog id the trigger opens. */
  id: string
  /** Search page the trigger links to before hydration, without JavaScript, or on a modified click. */
  fallbackHref: string
  search: SiteSearchProvider
  shortcut?: boolean
  /** Dialog copy, plus `open` for the trigger text. */
  labels?: (SearchDialogProps['labels'] & { open?: string }) | undefined
}

/** Site search: a trigger link for the header and the modal SearchDialog it opens. */
export const SiteSearchDialog = ({ fallbackHref, id, labels, search, shortcut = true }: SiteSearchDialogProps) => (
  <>
    <SearchDialogTrigger className="site-search-trigger" fallbackHref={fallbackHref} label={labels?.open} target={id} />
    <SearchDialog id={id} labels={labels} search={search} shortcut={shortcut} />
  </>
)
