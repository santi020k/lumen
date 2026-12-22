import {
  canLumenShareNatively,
  type LumenShareResultDetail,
  lumenShareResultEventName,
  lumenShareStartEventName,
  requestLumenNativeShare,
  restoreLumenShareFocus
} from '@santi020k/lumen-core'

import { queryScope, shareButtonScope } from '../scope.js'

const bindings = new Map<HTMLButtonElement, AbortController>()
const stale = new WeakSet<HTMLButtonElement>()

const share = async (button: HTMLButtonElement, signal: AbortSignal) => {
  if (!button.matches(shareButtonScope.selector) || button.ariaBusy === 'true') return

  button.focus({ preventScroll: true })
  button.ariaBusy = 'true'

  button.dispatchEvent(new CustomEvent(lumenShareStartEventName, { bubbles: true }))

  const result = await requestLumenNativeShare(button.ownerDocument.defaultView?.navigator, {
    text: button.dataset.shareText,
    title: button.dataset.shareTitle,
    url: button.dataset.shareUrl ?? ''
  })

  if (!button.matches(shareButtonScope.selector)) {
    stale.add(button)
    return
  }

  button.ariaBusy = null

  if (signal.aborted || !button.isConnected) return

  restoreLumenShareFocus(button)

  button.dispatchEvent(
    new CustomEvent<LumenShareResultDetail>(lumenShareResultEventName, { bubbles: true, detail: { result } })
  )
}

export const initShareLinks = (scope: ParentNode): void => {
  for (const [button, controller] of bindings) {
    if (button.isConnected && button.matches(shareButtonScope.selector)) continue

    controller.abort()
    bindings.delete(button)
  }

  for (const button of queryScope(scope, shareButtonScope.selector, 'button')) {
    if (stale.delete(button) && button.ariaBusy === 'true') button.ariaBusy = null
    if (bindings.has(button) || !canLumenShareNatively(button.ownerDocument.defaultView?.navigator)) continue

    const controller = new AbortController()
    const { signal } = controller

    bindings.set(button, controller)

    button.hidden = false
    button.closest('[data-slot="share-links-native"]')?.removeAttribute('hidden')

    button.addEventListener(
      'click',
      () => {
        share(button, signal).catch(() => undefined)
      },
      { signal }
    )
  }
}

export const cleanupShareLinks = (): void => {
  for (const controller of bindings.values()) controller.abort()

  bindings.clear()
}

export const runtimeController = { init: initShareLinks, cleanup: cleanupShareLinks }
