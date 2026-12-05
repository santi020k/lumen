/**
 * Client helpers for SearchDialog. Call `bindLumenSearchDialog` from a page script to supply
 * results; the dialog and its trigger render and fall back to a link without it.
 */
export {
  bindLumenSearchDialog,
  type LumenSearchDialogRequestDetail,
  type LumenSearchProvider,
  type LumenSearchResult,
  type LumenSearchResults,
  lumenSearchDialogRequestEvent,
  readLumenSearchDialogRequest
} from '@santi020k/lumen-core'
