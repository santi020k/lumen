const bindings = new WeakMap<HTMLElement, () => void>()

/** Elements Link styles its authored native anchor; the anchor owns navigation. */
export const createChangelogLink = (document: Document, label: string, href: string): HTMLElement => {
  const wrapper = document.createElement('lumen-link')
  const anchor = document.createElement('a')

  anchor.textContent = label
  anchor.setAttribute('href', href)
  wrapper.append(anchor)

  return wrapper
}

export const bindChangelogRequests = (root: HTMLElement): (() => void) => {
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

      const action = event.target.closest<HTMLElement>('[data-changelog-retry]')

      if (
        !action ||
        action.closest('[data-lumen-changelog-recipe]') !== root ||
        action.matches(':disabled, [disabled]:not([disabled="false"]), [aria-disabled="true"]')
      )
        return

      root.dispatchEvent(new CustomEvent('lumen:changelog-retry-request', { bubbles: true, composed: true }))
    },
    { signal: controller.signal }
  )
  bindings.set(root, cleanup)

  return cleanup
}

export const mountChangelogRequests = (scope: ParentNode): void => {
  for (const root of scope.querySelectorAll<HTMLElement>('[data-lumen-changelog-recipe]')) bindChangelogRequests(root)
}

/** Recover an action removed by a confirmed host update without stealing focus the user moved. */
export const restoreChangelogRequestFocus = (previous: HTMLElement | null, target: HTMLElement | null): void => {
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
