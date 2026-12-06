/**
 * Surfaces an error without interrupting the caller, through `reportError` or an asynchronous
 * rethrow in browsers without it (Safari before 15.4).
 */
export const reportLumenError = (error: unknown, document: Document): void => {
  const view = document.defaultView

  if (typeof view?.reportError === 'function') {
    view.reportError(error)

    return
  }

  globalThis.setTimeout(() => {
    throw error
  })
}
