import { queryScope } from '../scope.js'

const filterItems = (input: HTMLInputElement, items: HTMLElement[]): void => {
  const query = input.value.trim().toLowerCase()

  for (const item of items) {
    const text = item.textContent.toLowerCase()

    item.hidden = Boolean(query) && !text.includes(query)
  }
}

const bindCommand = (root: HTMLElement): void => {
  if (root.dataset.uiBound === 'true') return

  const input = root.querySelector<HTMLInputElement>('input[type="search"], input[type="text"], input:not([type])')

  if (!input) return

  root.dataset.uiBound = 'true'

  const items = [...root.querySelectorAll<HTMLElement>('[data-ui-command-item], [role="option"], option')]

  input.addEventListener('input', () => {
    filterItems(input, items)
  })

  // The feature binds lazily, so a query typed before it loaded has not filtered the list yet. Replay the
  // input so the filter runs and listeners that sync after it, such as a result count, see the result.
  if (input.value) input.dispatchEvent(new Event('input', { bubbles: true }))
}

export const initCommand = (scope: ParentNode): void => {
  for (const root of queryScope(scope, '[data-ui-command]')) bindCommand(root)
}
