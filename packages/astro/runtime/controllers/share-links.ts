import {
  canLumenShareNatively,
  type LumenShareResultDetail,
  lumenShareResultEventName,
  lumenShareStartEventName,
  requestLumenNativeShare,
  restoreLumenShareFocus
} from '@santi020k/lumen-core'

import { queryScope } from '../scope.js'

const bindings = new Map<HTMLButtonElement, AbortController>()

const reveal = (button: HTMLButtonElement): void => {
  button.hidden = false

  const item = button.closest<HTMLElement>('[data-slot="share-links-native"]')

  if (item) item.hidden = false
}

const shareFrom = async (button: HTMLButtonElement, signal: AbortSignal): Promise<void> => {
  if (button.getAttribute('aria-busy') === 'true') return

  button.setAttribute('aria-busy', 'true')

  button.dispatchEvent(new CustomEvent(lumenShareStartEventName, { bubbles: true }))

  // requestLumenNativeShare resolves every outcome, so the busy state always clears.
  const result = await requestLumenNativeShare(button.ownerDocument.defaultView?.navigator, {
    text: button.dataset.shareText,
    title: button.dataset.shareTitle,
    url: button.dataset.shareUrl ?? ''
  })

  button.removeAttribute('aria-busy')

  if (signal.aborted) return

  restoreLumenShareFocus(button)

  button.dispatchEvent(
    new CustomEvent<LumenShareResultDetail>(lumenShareResultEventName, { bubbles: true, detail: { result } })
  )
}

/** Reveals native share buttons only where navigator.share exists; they stay hidden otherwise. */
export const initShareLinks = (scope: ParentNode): void => {
  for (const button of queryScope(scope, '[data-ui-share-native]', 'button')) {
    if (bindings.has(button)) continue

    if (!canLumenShareNatively(button.ownerDocument.defaultView?.navigator)) continue

    const controller = new AbortController()

    bindings.set(button, controller)

    reveal(button)

    button.addEventListener(
      'click',
      () => {
        shareFrom(button, controller.signal).catch(() => undefined)
      },
      { signal: controller.signal }
    )
  }
}

export const cleanupShareLinks = (): void => {
  for (const controller of bindings.values()) controller.abort()

  bindings.clear()
}
