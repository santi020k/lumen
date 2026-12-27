export interface LumenTransferController {
  destroy: () => void
}

type TransferSide = 'source' | 'target'

const itemSelector = '.ui-transfer__item'
const checkboxSelector = '[data-ui-transfer-item]'
const valuesSelector = '[data-ui-transfer-values]'

const getTransferLists = (root: HTMLElement): Map<string, HTMLElement> => {
  const lists = new Map<string, HTMLElement>()

  for (const list of root.querySelectorAll<HTMLElement>('[data-ui-transfer-list]')) {
    if (list.dataset.side) lists.set(list.dataset.side, list)
  }

  return lists
}

/** Each empty message names its list's side and shows only while that list has no items. */
const syncEmptyMessages = (root: HTMLElement, lists: ReadonlyMap<string, HTMLElement>): void => {
  for (const message of root.querySelectorAll<HTMLElement>('[data-ui-transfer-empty]')) {
    const list = lists.get(message.dataset.uiTransferEmpty ?? '')

    if (list) message.hidden = list.querySelector(itemSelector) !== null
  }
}

const getValuesHost = (root: HTMLElement): HTMLElement => {
  const existing = root.querySelector<HTMLElement>(valuesSelector)

  if (existing) return existing

  const host = root.ownerDocument.createElement('span')

  host.hidden = true

  host.dataset.uiTransferValues = ''

  root.append(host)

  return host
}

/** Writes one hidden input per selected item, so the selection is submitted under the control's name. */
const syncFormValues = (root: HTMLElement, target: HTMLElement | undefined): void => {
  const name = root.dataset.uiTransferName ?? root.getAttribute('name')

  if (!name || !target) {
    root.querySelector(valuesSelector)?.replaceChildren()

    return
  }

  const inputs = [...target.querySelectorAll<HTMLInputElement>(checkboxSelector)].map(checkbox => {
    const input = root.ownerDocument.createElement('input')

    input.type = 'hidden'

    input.name = name

    input.value = checkbox.value

    return input
  })

  getValuesHost(root).replaceChildren(...inputs)
}

/**
 * Runs a rendered Transfer: moves checked items between its lists, dispatches `ui:transfer-change`,
 * submits the selected items under the control's name, and restores the first arrangement when its
 * form is reset.
 */
export const createLumenTransferController = (root: HTMLElement): LumenTransferController => {
  const listeners = new AbortController()
  const { signal } = listeners
  const lists = getTransferLists(root)
  const initialLists = new Map<Element, HTMLElement>()

  const sync = (): void => {
    for (const list of lists.values()) {
      for (const item of list.querySelectorAll(itemSelector)) {
        if (!initialLists.has(item)) initialLists.set(item, list)
      }
    }

    syncEmptyMessages(root, lists)

    syncFormValues(root, lists.get('target'))
  }

  const move = (fromSide: TransferSide, toSide: TransferSide): void => {
    const from = lists.get(fromSide)
    const to = lists.get(toSide)

    if (!from || !to) return

    const moved: string[] = []

    for (const checkbox of from.querySelectorAll<HTMLInputElement>(checkboxSelector)) {
      const item = checkbox.checked ? checkbox.closest<HTMLElement>(itemSelector) : null

      if (!item) continue

      checkbox.checked = false

      to.append(item)

      moved.push(checkbox.value)
    }

    if (!moved.length) return

    sync()

    root.dispatchEvent(
      new CustomEvent('ui:transfer-change', {
        bubbles: true,
        detail: { from: fromSide, to: toSide, values: moved }
      })
    )
  }

  const restore = (): void => {
    for (const [item, list] of initialLists) {
      // The page can remove items after setup; reset doesn't bring those back.
      if (root.contains(item)) list.append(item)
      else initialLists.delete(item)
    }

    sync()
  }

  // Application code can also add or remove items, for example after loading them.
  const observer = new MutationObserver(sync)

  for (const list of lists.values()) observer.observe(list, { childList: true, subtree: true })

  for (const button of root.querySelectorAll<HTMLButtonElement>('[data-ui-transfer-move]')) {
    button.addEventListener(
      'click',
      () => {
        if (button.dataset.uiTransferMove === 'target') move('source', 'target')
        else if (button.dataset.uiTransferMove === 'source') move('target', 'source')
      },
      { signal }
    )
  }

  root.closest('form')?.addEventListener(
    'reset',
    event => {
      globalThis.setTimeout(() => {
        if (!event.defaultPrevented && !signal.aborted && root.isConnected) restore()
      })
    },
    { signal }
  )

  sync()

  return {
    destroy: () => {
      listeners.abort()

      observer.disconnect()
    }
  }
}
