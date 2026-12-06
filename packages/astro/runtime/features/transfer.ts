import { queryScope } from '../scope.js'

const bindTransfers = (root: HTMLElement): void => {
  if (root.dataset.uiBound === 'true') return

  root.dataset.uiBound = 'true'

  const lists = new Map<string, HTMLElement>()

  for (const list of root.querySelectorAll<HTMLElement>('[data-ui-transfer-list]')) {
    if (list.dataset.side) {
      lists.set(list.dataset.side, list)
    }
  }

  // Each empty message names its list's side and shows only while that list has no items.
  const syncEmptyMessages = (): void => {
    for (const message of root.querySelectorAll<HTMLElement>('[data-ui-transfer-empty]')) {
      const list = lists.get(message.dataset.uiTransferEmpty ?? '')

      if (list) message.hidden = list.querySelector('.ui-transfer__item') !== null
    }
  }

  syncEmptyMessages()

  // Application code can also add or remove items, for example after loading them.
  const listObserver = new MutationObserver(syncEmptyMessages)

  for (const list of lists.values()) listObserver.observe(list, { childList: true, subtree: true })

  const move = (fromSide: string, toSide: string): void => {
    const from = lists.get(fromSide)
    const to = lists.get(toSide)

    if (!from || !to) return

    const moved: string[] = []

    for (const checkbox of from.querySelectorAll<HTMLInputElement>('[data-ui-transfer-item]')) {
      if (!checkbox.checked) continue

      const item = checkbox.closest<HTMLElement>('.ui-transfer__item')

      if (item) {
        checkbox.checked = false

        to.append(item)

        moved.push(checkbox.value)
      }
    }

    if (moved.length) {
      syncEmptyMessages()

      root.dispatchEvent(
        new CustomEvent('ui:transfer-change', {
          bubbles: true,
          detail: { from: fromSide, to: toSide, values: moved }
        })
      )
    }
  }

  for (const button of root.querySelectorAll<HTMLButtonElement>('[data-ui-transfer-move]')) {
    button.addEventListener('click', () => {
      if (button.dataset.uiTransferMove === 'target') {
        move('source', 'target')
      } else if (button.dataset.uiTransferMove === 'source') {
        move('target', 'source')
      }
    })
  }
}

export const initTransfers = (scope: ParentNode): void => {
  for (const root of queryScope(scope, '[data-ui-transfer]')) bindTransfers(root)
}
