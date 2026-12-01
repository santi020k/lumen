import { getPanel, setOpen, shouldRestorePanelFocus } from '../panels.js'
import { getScopeActiveElement } from '../relationships.js'
import { queryScope } from '../scope.js'

import { getLoopedIndex, shouldIgnoreKeydown } from './shared.js'

const isCascaderOptionAvailable = (option: HTMLButtonElement): boolean =>
  !option.matches(':disabled') && !option.closest('[hidden], [inert]')

const getCascaderOptions = (column: HTMLElement): HTMLButtonElement[] =>
  [...column.querySelectorAll<HTMLButtonElement>('[data-ui-cascader-option]')].filter(isCascaderOptionAvailable)

const closeCascaderPanel = (trigger: HTMLElement | undefined, panel: HTMLElement | null): void => {
  if (!trigger || !panel) return

  const restoreFocus = shouldRestorePanelFocus(panel)

  setOpen(trigger, panel, false)

  if (restoreFocus) trigger.focus({ preventScroll: true })
}

const resetCascaderColumns = (column: HTMLElement | null, columns: HTMLElement[]): void => {
  if (column) {
    const columnIndex = columns.indexOf(column)

    for (const descendant of columns.slice(columnIndex + 1)) {
      descendant.hidden = true

      for (const descendantOption of descendant.querySelectorAll<HTMLElement>('[data-ui-cascader-option]')) {
        descendantOption.dataset.active = 'false'

        descendantOption.setAttribute('aria-selected', 'false')
      }
    }

    for (const sibling of column.querySelectorAll<HTMLElement>('[data-ui-cascader-option]')) {
      sibling.dataset.active = 'false'

      sibling.setAttribute('aria-selected', 'false')
    }
  }
}

const openCascaderColumn = (root: HTMLElement, option: HTMLButtonElement, event: KeyboardEvent): void => {
  if (event.key === 'ArrowRight') {
    if (option.matches(':disabled, [aria-disabled="true"]')) return

    const nextSelector = option.dataset.uiCascaderNext
    const next = nextSelector ? root.querySelector<HTMLElement>(nextSelector) : null

    if (!next) return

    event.preventDefault()

    option.click()

    if (!next.hidden) getCascaderOptions(next)[0]?.focus()
  }
}

const closeCascaderColumn = (columns: HTMLElement[], columnIndex: number, event: KeyboardEvent): void => {
  if (event.key !== 'ArrowLeft' || columnIndex <= 0) return

  event.preventDefault()

  const previousColumn = columns.findLast((candidate, index) => index < columnIndex && !candidate.hidden)

  for (const descendant of columns.slice(columnIndex)) {
    descendant.hidden = true
  }

  if (previousColumn) {
    const options = getCascaderOptions(previousColumn)
    const previousOption = options.find(option => option.dataset.active === 'true') ?? options[0]

    previousOption?.focus()
  }
}

interface CascaderParts {
  columns: HTMLElement[]
  input: HTMLInputElement | undefined
  options: HTMLButtonElement[]
  panel: HTMLElement | null
  trigger: HTMLElement | undefined
  valueLabel: HTMLElement | undefined
}

const restoreAttribute = (element: HTMLElement, name: string, value: string | null): void => {
  if (value === null) element.removeAttribute(name)
  else element.setAttribute(name, value)
}

const cascaderResets = new WeakMap<HTMLElement, (form: HTMLFormElement, event: Event) => void>()
const resetScopes = new WeakSet<Document | ShadowRoot>()

const listenForCascaderResets = (root: HTMLElement): void => {
  const tree = root.getRootNode()
  const scope = tree instanceof ShadowRoot ? tree : root.ownerDocument

  if (resetScopes.has(scope)) return

  resetScopes.add(scope)

  scope.addEventListener(
    'reset',
    event => {
      const form = event.target

      if (!(form instanceof HTMLFormElement)) return

      for (const picker of queryScope(scope, '[data-ui-cascader]')) {
        cascaderResets.get(picker)?.(form, event)
      }
    },
    true
  )
}

const bindCascaderReset = (root: HTMLElement, parts: CascaderParts): void => {
  const { columns, input, options, panel, trigger, valueLabel } = parts
  const ownerForm = (): HTMLFormElement | null => (input ? input.form : root.closest('form'))
  const initialValue = input?.value ?? ''
  const labelNodes = [...(valueLabel?.childNodes ?? [])]
  const initialColumns = columns.map(column => ({ column, hidden: column.hidden }))

  const initialOptions = options.map(option => ({
    active: option.getAttribute('data-active'),
    option,
    selected: option.getAttribute('aria-selected')
  }))

  const owns = (element: Element): boolean => element.closest('[data-ui-cascader]') === root

  const restoreSelection = (): void => {
    if (input && owns(input)) input.value = initialValue

    if (valueLabel && owns(valueLabel)) valueLabel.replaceChildren(...labelNodes)

    for (const { column, hidden } of initialColumns) {
      if (owns(column)) column.hidden = hidden
    }

    for (const { active, option, selected } of initialOptions) {
      if (!owns(option)) continue

      restoreAttribute(option, 'data-active', active)

      restoreAttribute(option, 'aria-selected', selected)
    }
  }

  const closeAfterReset = (restoreFocus: boolean): void => {
    if (!trigger || !panel || !owns(trigger) || !owns(panel)) return

    setOpen(trigger, panel, false)

    if (restoreFocus) trigger.focus({ preventScroll: true })
  }

  cascaderResets.set(root, (form, event) => {
    if (ownerForm() !== form) return

    queueMicrotask(() => {
      if (event.defaultPrevented || !root.isConnected || ownerForm() !== form) return

      const restoreFocus = panel?.contains(getScopeActiveElement(panel)) ?? false

      restoreSelection()

      closeAfterReset(restoreFocus)
    })
  })
}

const bindCascaders = (root: HTMLElement): void => {
  if (root.matches('lumen-cascader, [data-ui-owner]')) return

  listenForCascaderResets(root)

  if (root.dataset.uiCascaderBound === 'true') return

  root.dataset.uiCascaderBound = 'true'

  const owns = (element: Element): boolean => element.closest('[data-ui-cascader]') === root
  const valueLabel = [...root.querySelectorAll<HTMLElement>('[data-ui-cascader-value]')].find(owns)
  const input = [...root.querySelectorAll<HTMLInputElement>('[data-ui-cascader-input]')].find(owns)
  const trigger = [...root.querySelectorAll<HTMLElement>('[data-ui-trigger]')].find(owns)
  const panel = trigger ? getPanel(trigger) : null
  const columns = [...root.querySelectorAll<HTMLElement>('.ui-cascader__column')].filter(owns)
  const options = [...root.querySelectorAll<HTMLButtonElement>('[data-ui-cascader-option]')].filter(owns)

  bindCascaderReset(root, { columns, input, options, panel, trigger, valueLabel })

  for (const option of options) {
    option.addEventListener('click', event => {
      if (
        event.defaultPrevented ||
        option.matches(':disabled, [aria-disabled="true"]') ||
        option.closest('[hidden], [inert]')
      )
        return

      const column = option.closest<HTMLElement>('.ui-cascader__column')

      resetCascaderColumns(column, columns)

      option.dataset.active = 'true'

      option.setAttribute('aria-selected', 'true')

      const nextSelector = option.dataset.uiCascaderNext
      const next = nextSelector ? root.querySelector<HTMLElement>(nextSelector) : null

      if (next) {
        next.hidden = false

        return
      }

      const value = option.dataset.value ?? option.textContent.trim()

      if (valueLabel) {
        valueLabel.textContent = option.dataset.label ?? option.textContent.trim()
      }

      if (input) {
        input.value = value
      }

      closeCascaderPanel(trigger, panel)

      root.dispatchEvent(new CustomEvent('ui:cascader-change', { bubbles: true, detail: { value } }))
    })
  }

  panel?.addEventListener('keydown', event => {
    if (shouldIgnoreKeydown(event)) return

    const target = event.target

    if (!(target instanceof HTMLElement)) return

    const option = target.closest<HTMLButtonElement>('[data-ui-cascader-option]')
    const column = option?.closest<HTMLElement>('.ui-cascader__column')

    if (!option || !column || option.closest('[data-ui-cascader]') !== root) return

    if (!isCascaderOptionAvailable(option)) return

    const columnIndex = columns.indexOf(column)
    const options = getCascaderOptions(column)

    if (['ArrowDown', 'ArrowUp', 'Home', 'End'].includes(event.key)) {
      event.preventDefault()

      const currentIndex = options.indexOf(option)
      const nextIndex = getLoopedIndex(event.key, currentIndex, options.length, ['ArrowDown'])

      options[nextIndex]?.focus()

      return
    }

    openCascaderColumn(root, option, event)

    closeCascaderColumn(columns, columnIndex, event)
  })
}

export const initCascaders = (scope: ParentNode): void => {
  for (const root of queryScope(scope, '[data-ui-cascader]')) bindCascaders(root)
}
