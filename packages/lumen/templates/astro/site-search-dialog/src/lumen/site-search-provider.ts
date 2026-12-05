import {
  bindLumenSearchDialog,
  type LumenSearchProvider,
  type LumenSearchResult
} from '@santi020k/lumen-astro/search-dialog'

export type SiteSearchResult = LumenSearchResult

export type SiteSearchProvider = LumenSearchProvider

const bindings = new Map<string, () => void>()

/**
 * Supplies results to the SiteSearchDialog with `id`. Calling it again for the same id, for
 * example after a client-side navigation, replaces the previous provider. Returns whether the
 * dialog is on the page now; the provider also answers a dialog rendered later.
 *
 * The provider receives the trimmed query and an AbortSignal that a newer query aborts. Results
 * keep only `http:` and `https:` links and drop duplicates.
 */
export const setSiteSearchProvider = (id: string, provider: SiteSearchProvider): boolean => {
  bindings.get(id)?.()

  bindings.set(id, bindLumenSearchDialog(id, provider))

  return document.getElementById(id)?.hasAttribute('data-ui-search-dialog') === true
}
