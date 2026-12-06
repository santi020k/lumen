import { resolveLumenOptionalText } from '@santi020k/lumen-core/text'

/**
 * Runs `callback` once the host's authored children are available.
 *
 * A synchronous `customElements.define` in `<head>` can upgrade an element as soon as its start tag
 * is parsed, before the parser appends its children. While the document is still loading, the
 * callback waits for `DOMContentLoaded`; otherwise it runs immediately. Abort the returned
 * controller, for example on disconnect, to cancel a pending wait.
 */
export const whenLumenChildrenParsed = (host: HTMLElement, callback: () => void): AbortController | undefined => {
  const document = host.ownerDocument

  if (document.readyState !== 'loading') {
    callback()

    return undefined
  }

  const wait = new AbortController()

  document.addEventListener(
    'DOMContentLoaded',
    () => {
      if (!wait.signal.aborted) callback()
    },
    { once: true, signal: wait.signal }
  )

  return wait
}

/** Reads an attribute as text, treating a missing, empty, or whitespace-only value as absent. */
export const readLumenTextAttribute = (host: Element, name: string): string | undefined =>
  resolveLumenOptionalText(host.getAttribute(name))

/** Keeps an upgraded CopyButton's generated feedback text in step with changed labels. */
export const syncLumenCopyStateText = (copy: Element, copiedLabel: string, errorLabel: string): void => {
  const copied = copy.querySelector('[data-slot="copy-copied"]')
  const error = copy.querySelector('[data-slot="copy-error"]')

  if (copied) copied.textContent = copiedLabel

  if (error) error.textContent = errorLabel
}
