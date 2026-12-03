const bindings = new WeakMap<HTMLElement, () => void>()

/** Elements Link styles its authored native anchor; the anchor owns navigation. */
export const createNotificationLink = (document: Document, label: string, href: string): HTMLElement => {
  const wrapper = document.createElement('lumen-link')
  const anchor = document.createElement('a')

  anchor.textContent = label
  anchor.setAttribute('href', href)
  wrapper.append(anchor)

  return wrapper
}

/** Bind request events only. The host owns acknowledgements and the next snapshot. */
export const bindNotificationBellRequests = (root: HTMLElement): (() => void) => {
  const existing = bindings.get(root)

  if (existing) return existing

  const controller = new AbortController()
  const cleanup = (): void => {
    controller.abort()
    bindings.delete(root)
  }

  root.addEventListener(
    'click',
    event => {
      if (event.defaultPrevented || !(event.target instanceof Element)) return

      const action = event.target.closest<HTMLElement>('[data-notification-read-id], [data-notification-retry]')

      if (
        !action ||
        action.closest('[data-lumen-notification-recipe]') !== root ||
        action.matches(':disabled, [disabled]:not([disabled="false"]), [aria-disabled="true"]')
      )
        return

      const id = action.dataset.notificationReadId

      root.dispatchEvent(
        new CustomEvent(id === undefined ? 'lumen:notification-retry-request' : 'lumen:notification-read-request', {
          bubbles: true,
          composed: true,
          detail: id === undefined ? undefined : { id }
        })
      )
    },
    { signal: controller.signal }
  )
  bindings.set(root, cleanup)

  return cleanup
}

export const mountNotificationBellRequests = (scope: ParentNode): void => {
  for (const root of scope.querySelectorAll<HTMLElement>('[data-lumen-notification-recipe]'))
    bindNotificationBellRequests(root)
}

/** Recover an action removed by a confirmed host update without stealing focus the user moved. */
export const restoreNotificationRequestFocus = (previous: HTMLElement | null, target: HTMLElement | null): void => {
  if (!previous || !target?.isConnected || target.closest('[hidden], [inert], [aria-hidden="true"]')) return

  const document = previous.ownerDocument
  const active = document.activeElement

  if (
    previous.isConnected &&
    !previous.matches(':disabled, [disabled]:not([disabled="false"]), [aria-disabled="true"]')
  )
    return

  if (active !== previous && active !== document.body && active !== null) return

  target.focus()
}
