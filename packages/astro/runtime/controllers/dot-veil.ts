import { type LumenDotVeilChangeDetail, lumenDotVeilChangeEvent } from '@santi020k/lumen-core'

import { queryScope } from '../scope.js'

const cleanups = new Map<HTMLElement, () => void>()

const owned = (root: HTMLElement, selector: string): HTMLElement | undefined =>
  Array.from(root.querySelectorAll<HTMLElement>(selector)).find(
    element => element.closest('[data-ui-dot-veil]') === root
  )

/** Opens and closes one veil from its button. The dots follow `data-state` on their own. */
const bind = (root: HTMLElement): (() => void) => {
  const toggle = owned(root, '[data-ui-dot-veil-toggle]')

  if (!toggle) return () => undefined

  const onClick = (): void => {
    const open = root.dataset.state !== 'open'
    const label = owned(root, '[data-slot="dot-veil-toggle-label"]')
    const text = root.getAttribute(`data-ui-dot-veil-${open ? 'hide' : 'show'}-label`)

    root.dataset.state = open ? 'open' : 'closed'

    toggle.setAttribute('aria-expanded', String(open))

    if (label && text) label.textContent = text

    root.dispatchEvent(
      new CustomEvent<LumenDotVeilChangeDetail>(lumenDotVeilChangeEvent, {
        bubbles: true,
        composed: true,
        detail: { open }
      })
    )
  }

  toggle.addEventListener('click', onClick)

  return () => {
    toggle.removeEventListener('click', onClick)
  }
}

/** Binds every Astro veil in scope once and releases the ones that left the document. */
const init = (scope: ParentNode): void => {
  for (const [root, cleanup] of cleanups) {
    if (root.isConnected) continue

    cleanup()

    cleanups.delete(root)
  }

  // Only Astro markup carries this attribute; React and Elements handle their own buttons.
  for (const root of queryScope(scope, '[data-ui-dot-veil]')) if (!cleanups.has(root)) cleanups.set(root, bind(root))
}

const cleanup = (): void => {
  for (const release of cleanups.values()) release()

  cleanups.clear()
}

export const runtimeController = { cleanup, init }
