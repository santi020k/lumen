import { setOpen, shouldRestorePanelFocus } from '../panels.js'
import { queryScope } from '../scope.js'

const closeTreeSelectPanel = (trigger: HTMLElement | null, panel: HTMLElement | null): void => {
  if (!trigger || !panel) return

  const restoreFocus = shouldRestorePanelFocus(panel)

  setOpen(trigger, panel, false)

  if (restoreFocus) trigger.focus({ preventScroll: true })
}

const bindTreeSelects = (root: HTMLElement): void => {
  if (root.dataset.uiTreeSelectBound === 'true') return

  root.dataset.uiTreeSelectBound = 'true'

  const valueLabel = root.querySelector<HTMLElement>('[data-ui-tree-select-value]')
  const input = root.querySelector<HTMLInputElement>('[data-ui-tree-select-input]')
  const trigger = root.querySelector<HTMLElement>('[data-ui-trigger]')
  const panel = root.querySelector<HTMLElement>('[data-ui-panel]')
  const items = [...root.querySelectorAll<HTMLElement>('[data-ui-panel] [data-value]')]
  const host = panel ?? root

  // Delegated like the dropdown menu and Popconfirm: a click handler on an item runs before this
  // bubbling listener, so a consumer that calls preventDefault() cancels the selection.
  host.addEventListener('click', event => {
    const item = event.target instanceof Element ? event.target.closest<HTMLElement>('[data-value]') : null

    if (event.defaultPrevented || !item || !items.includes(item)) return

    if (item.matches(':disabled, [aria-disabled="true"]') || item.closest('[hidden], [inert]')) {
      event.preventDefault()

      return
    }

    const value = item.dataset.value ?? ''

    for (const candidate of items) {
      candidate.setAttribute('aria-selected', String(candidate === item))
    }

    if (valueLabel) {
      valueLabel.textContent = item.textContent.trim()
    }

    if (input) {
      input.value = value
    }

    closeTreeSelectPanel(trigger, panel)

    root.dispatchEvent(new CustomEvent('ui:tree-select-change', { bubbles: true, detail: { value } }))
  })
}

export const initTreeSelects = (scope: ParentNode): void => {
  for (const root of queryScope(scope, '[data-ui-tree-select]')) bindTreeSelects(root)
}
