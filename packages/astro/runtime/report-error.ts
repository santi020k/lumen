/**
 * Reports a runtime failure without interrupting the caller: dispatches `ui:runtime-error` on the
 * document, then surfaces the error through `reportError`, or an asynchronous rethrow in browsers
 * without it (Safari before 15.4).
 */
export const reportLumenRuntimeError = (error: unknown, document: Document = globalThis.document): void => {
  const view = document.defaultView
  const EventConstructor = view?.CustomEvent ?? CustomEvent

  document.dispatchEvent(new EventConstructor('ui:runtime-error', { detail: { error } }))

  if (typeof view?.reportError === 'function') {
    view.reportError(error)

    return
  }

  globalThis.setTimeout(() => {
    throw error
  })
}
