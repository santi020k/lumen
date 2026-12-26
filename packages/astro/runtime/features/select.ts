import { getScopeActiveElement } from '../relationships.js'
import { queryScope } from '../scope.js'
import type { LumenRuntimeController } from '../types.js'

import { getLoopedIndex, isOwnedByAnotherAdapter } from './shared.js'

export const closeSelect = (root: HTMLElement): void => {
  if (isOwnedByAnotherAdapter(root)) return

  const trigger = root.querySelector<HTMLElement>('[data-ui-select-trigger]')
  const listbox = root.querySelector<HTMLElement>('[data-ui-select-list]')

  if (!trigger || !listbox) return

  trigger.setAttribute('aria-expanded', 'false')

  listbox.hidden = true

  listbox.dataset.state = 'closed'
}

const openSelect = (root: HTMLElement): void => {
  const trigger = root.querySelector<HTMLElement>('[data-ui-select-trigger]')
  const listbox = root.querySelector<HTMLElement>('[data-ui-select-list]')

  if (!trigger || !listbox) return

  trigger.setAttribute('aria-expanded', 'true')

  listbox.hidden = false

  listbox.dataset.state = 'open'
}

const getSelectItems = (root: HTMLElement): HTMLElement[] => [
  ...root.querySelectorAll<HTMLElement>('[data-ui-select-option]')
]

const getEnabledSelectItems = (root: HTMLElement): HTMLElement[] =>
  getSelectItems(root).filter(item => !item.hasAttribute('disabled') && item.getAttribute('aria-disabled') !== 'true')

const getSelectedSelectItem = (root: HTMLElement): HTMLElement | undefined =>
  getEnabledSelectItems(root).find(item => item.getAttribute('aria-selected') === 'true')

const isPrintableKey = (event: KeyboardEvent): boolean =>
  event.key.length === 1 && !event.altKey && !event.ctrlKey && !event.metaKey

/**
 * Reads an option's own disabled state. Current Chromium and WebKit also match :disabled on every
 * option of a disabled select, which would keep options disabled after the select is enabled.
 */
const isOptionDisabled = (option: HTMLOptionElement): boolean => {
  const group = option.parentElement

  // Match the group by name, not constructor: a group adopted from another document keeps its own.
  return (
    option.disabled ||
    (group?.namespaceURI === 'http://www.w3.org/1999/xhtml' &&
      group.localName === 'optgroup' &&
      group.hasAttribute('disabled'))
  )
}

const renderSelectOptions = (select: HTMLSelectElement, listbox: HTMLElement): void => {
  const items = [...select.options]
    .filter(option => !option.hasAttribute('data-ui-select-placeholder'))
    .map(option => {
      const item = document.createElement('button')

      item.type = 'button'

      item.role = 'option'

      item.dataset.uiSelectOption = ''

      item.dataset.value = option.value

      item.tabIndex = -1

      item.textContent = option.label

      if (isOptionDisabled(option)) {
        item.disabled = true

        item.setAttribute('aria-disabled', 'true')
      }

      return item
    })

  listbox.replaceChildren(...items)
}

const getSelectPlaceholder = (placeholder: HTMLOptionElement | null): string =>
  placeholder?.textContent.trim() || 'Select an option'

const syncSelectValue = (root: HTMLElement): void => {
  const select = root.querySelector<HTMLSelectElement>('[data-ui-select-native]')
  const trigger = root.querySelector<HTMLElement>('[data-ui-select-trigger]')
  const value = root.querySelector<HTMLElement>('[data-ui-select-value]')

  if (!select || !trigger || !value) return

  const selectedOption = select.selectedOptions[0]
  const hasSelection = selectedOption !== undefined && !selectedOption.hasAttribute('data-ui-select-placeholder')
  const placeholder = select.querySelector<HTMLOptionElement>('[data-ui-select-placeholder]')

  value.textContent = hasSelection ? selectedOption.label : getSelectPlaceholder(placeholder)

  root.dataset.placeholder = hasSelection ? 'false' : 'true'

  for (const item of getSelectItems(root)) {
    item.setAttribute('aria-selected', String(hasSelection && item.dataset.value === select.value))
  }
}

const selectSelectOption = (root: HTMLElement, item: HTMLElement): void => {
  const select = root.querySelector<HTMLSelectElement>('[data-ui-select-native]')
  const trigger = root.querySelector<HTMLElement>('[data-ui-select-trigger]')

  if (!select || !trigger || item.hasAttribute('disabled') || item.getAttribute('aria-disabled') === 'true') return

  select.value = item.dataset.value ?? ''

  select.dispatchEvent(new Event('input', { bubbles: true }))

  select.dispatchEvent(new Event('change', { bubbles: true }))

  syncSelectValue(root)

  closeSelect(root)

  trigger.focus({ preventScroll: true })
}

const focusSelectOption = (root: HTMLElement, key: string, currentItem?: HTMLElement): void => {
  const items = getEnabledSelectItems(root)

  if (!items.length) return

  const current = currentItem ?? getSelectedSelectItem(root) ?? items[0]
  const currentIndex = current ? items.indexOf(current) : -1
  const nextItem = items[getLoopedIndex(key, Math.max(0, currentIndex), items.length, ['ArrowDown'])]

  nextItem?.focus()
}

// Triggers whose name came from associated labels, so later label changes may refresh them.
const labelNamedTriggers = new WeakSet<HTMLElement>()

// A wrapping label contains the Select itself, so its trigger value and option text stay out of the name.
const getLabelText = (node: Node, root: Element): string => {
  if (node === root) return ''

  if (!node.contains(root)) return node.textContent ?? ''

  return [...node.childNodes].map(child => getLabelText(child, root)).join(' ')
}

const getAssociatedLabelText = (select: HTMLSelectElement, root: Element): string =>
  [...select.labels]
    .map(label => getLabelText(label, root))
    .join(' ')
    .split(/\s+/u)
    .filter(Boolean)
    .join(' ')

const inferSelectLabel = (select: HTMLSelectElement, trigger: HTMLElement, listbox: HTMLElement): void => {
  const authored =
    trigger.hasAttribute('aria-labelledby') || (trigger.hasAttribute('aria-label') && !labelNamedTriggers.has(trigger))

  if (authored) return

  const text = getAssociatedLabelText(select, select.closest('[data-ui-select]') ?? select)

  if (!text) return

  trigger.setAttribute('aria-label', text)

  listbox.setAttribute('aria-label', text)

  labelNamedTriggers.add(trigger)
}

const focusSelectTrigger = (select: HTMLSelectElement, trigger: HTMLElement, listbox: HTMLElement): void => {
  inferSelectLabel(select, trigger, listbox)

  if (!select.matches(':disabled')) trigger.focus({ preventScroll: true })
}

const syncSelectLabels = (select: HTMLSelectElement, trigger: HTMLElement, listbox: HTMLElement): void => {
  for (const attribute of ['aria-label', 'aria-labelledby', 'aria-describedby']) {
    const value = select.getAttribute(attribute)

    if (value) {
      trigger.setAttribute(attribute, value)
    }
  }

  inferSelectLabel(select, trigger, listbox)

  for (const attribute of ['aria-label', 'aria-labelledby']) {
    const value = trigger.getAttribute(attribute)

    if (value) listbox.setAttribute(attribute, value)
  }

  for (const label of select.labels) {
    label.addEventListener('click', event => {
      event.preventDefault()

      focusSelectTrigger(select, trigger, listbox)
    })
  }

  // Labels added after setup activate the native control; keep that activation on the trigger.
  select.addEventListener('click', event => {
    event.preventDefault()

    focusSelectTrigger(select, trigger, listbox)
  })

  // Label text may change after setup, so names inferred from labels refresh when focus arrives.
  trigger.addEventListener('focus', () => {
    inferSelectLabel(select, trigger, listbox)
  })
}

const bindSelectState = (root: HTMLElement, select: HTMLSelectElement, trigger: HTMLButtonElement): void => {
  const sync = (): void => {
    trigger.disabled = select.disabled

    if (select.required) trigger.setAttribute('aria-required', 'true')
    else trigger.removeAttribute('aria-required')

    const invalid = select.getAttribute('aria-invalid')

    if (invalid === null) trigger.removeAttribute('aria-invalid')
    else trigger.setAttribute('aria-invalid', invalid)

    if (select.disabled) closeSelect(root)
  }

  sync()

  // Observe only the native control, without a document listener retaining removed fields.
  new MutationObserver(sync).observe(select, {
    attributeFilter: ['aria-invalid', 'disabled', 'required'],
    attributes: true
  })

  select.addEventListener('focus', () => {
    sync()

    // Validation checks and synthetic focus events must not move focus from another control.
    if (!select.matches(':disabled') && getScopeActiveElement(select) === select) {
      trigger.focus({ preventScroll: true })
    }
  })
}

const focusSelectedItem = (root: HTMLElement): void => {
  const item = getSelectedSelectItem(root) ?? getEnabledSelectItems(root)[0]

  item?.focus()
}

/** Rebuilds the list when the page adds, removes or changes options after setup. */
const observeSelectOptions = (select: HTMLSelectElement, onChange: () => void): void => {
  new MutationObserver(records => {
    if (records.some(record => record.type !== 'attributes' || record.target !== select)) onChange()
  }).observe(select, {
    attributeFilter: ['disabled', 'label', 'value'],
    attributes: true,
    characterData: true,
    childList: true,
    subtree: true
  })
}

const getEventSelectItem = (event: Event): HTMLElement | null =>
  event.target instanceof Element ? event.target.closest<HTMLElement>('[data-ui-select-option]') : null

const bindSelects = (root: HTMLElement): void => {
  if (root.dataset.uiBound === 'true' || isOwnedByAnotherAdapter(root)) return

  const select = root.querySelector<HTMLSelectElement>('[data-ui-select-native]')
  const control = root.querySelector<HTMLElement>('[data-ui-select-control]')
  const trigger = root.querySelector<HTMLButtonElement>('[data-ui-select-trigger]')
  const listbox = root.querySelector<HTMLElement>('[data-ui-select-list]')

  if (!select || !control || !trigger || !listbox) return

  root.dataset.uiBound = 'true'

  renderSelectOptions(select, listbox)

  control.hidden = false

  select.dataset.uiEnhanced = 'true'

  select.tabIndex = -1

  select.setAttribute('aria-hidden', 'true')

  bindSelectState(root, select, trigger)

  trigger.setAttribute('aria-haspopup', 'listbox')

  syncSelectLabels(select, trigger, listbox)

  let renderingOptions = false
  let typeahead = ''
  let typeaheadTimer = 0

  const focusTypeaheadOption = (currentItem?: HTMLElement): void => {
    const items = getEnabledSelectItems(root)

    if (!items.length || !typeahead) return

    const selectedItem = getSelectedSelectItem(root) ?? items[0]
    const current = currentItem ?? selectedItem
    const currentIndex = current ? items.indexOf(current) : -1
    const startIndex = Math.max(0, currentIndex + 1)
    const orderedItems = [...items.slice(startIndex), ...items.slice(0, startIndex)]
    const nextItem = orderedItems.find(item => item.textContent.trim().toLowerCase().startsWith(typeahead))

    nextItem?.focus()
  }

  const handleTypeahead = (event: KeyboardEvent, currentItem?: HTMLElement): boolean => {
    if (
      !isPrintableKey(event) ||
      (event.key === ' ' && (!typeahead || trigger.getAttribute('aria-expanded') !== 'true'))
    )
      return false

    event.preventDefault()

    typeahead += event.key.toLowerCase()

    window.clearTimeout(typeaheadTimer)

    typeaheadTimer = window.setTimeout(() => {
      typeahead = ''
    }, 700)

    openSelect(root)

    focusTypeaheadOption(currentItem)

    return true
  }

  syncSelectValue(root)

  closeSelect(root)

  observeSelectOptions(select, () => {
    const active = getScopeActiveElement(root)
    const focusedValue = getSelectItems(root).find(item => item === active)?.dataset.value

    renderingOptions = true

    renderSelectOptions(select, listbox)

    renderingOptions = false

    syncSelectValue(root)

    if (focusedValue === undefined) return

    const nextItem = getEnabledSelectItems(root).find(item => item.dataset.value === focusedValue)

    if (nextItem) nextItem.focus()
    else trigger.focus({ preventScroll: true })
  })

  root.addEventListener('focusout', event => {
    // Replacing the focused option also blurs it, but the list stays open.
    if (renderingOptions) return

    if (event.relatedTarget instanceof Node && root.contains(event.relatedTarget)) return

    typeahead = ''

    window.clearTimeout(typeaheadTimer)

    closeSelect(root)
  })

  trigger.addEventListener('click', () => {
    const isOpen = trigger.getAttribute('aria-expanded') === 'true'

    typeahead = ''

    window.clearTimeout(typeaheadTimer)

    if (isOpen) {
      closeSelect(root)
    } else {
      openSelect(root)
    }
  })

  trigger.addEventListener('keydown', event => {
    if (event.defaultPrevented || event.isComposing) return

    if (handleTypeahead(event)) return

    if (event.key === 'Escape' && !listbox.hidden) {
      event.preventDefault()

      closeSelect(root)

      return
    }

    const navigationKeys = ['ArrowDown', 'ArrowUp', 'Home', 'End', 'Enter', ' ']

    if (!navigationKeys.includes(event.key)) return

    event.preventDefault()

    typeahead = ''

    window.clearTimeout(typeaheadTimer)

    openSelect(root)

    if (event.key === 'Enter' || event.key === ' ') {
      focusSelectedItem(root)

      return
    }

    focusSelectOption(root, event.key)
  })

  select.addEventListener('change', () => {
    syncSelectValue(root)
  })

  select.form?.addEventListener('reset', () => {
    window.setTimeout(() => {
      syncSelectValue(root)
    })
  })

  listbox.addEventListener('click', event => {
    const item = getEventSelectItem(event)

    if (item) selectSelectOption(root, item)
  })

  listbox.addEventListener('keydown', event => {
    const item = getEventSelectItem(event)

    if (!item || event.defaultPrevented || event.isComposing) return

    if (handleTypeahead(event, item)) return

    if (event.key === 'Escape' && !listbox.hidden) {
      event.preventDefault()

      closeSelect(root)

      trigger.focus({ preventScroll: true })

      return
    }

    if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault()

      selectSelectOption(root, item)

      return
    }

    if (!['ArrowDown', 'ArrowUp', 'Home', 'End'].includes(event.key)) return

    event.preventDefault()

    typeahead = ''

    window.clearTimeout(typeaheadTimer)

    focusSelectOption(root, event.key, item)
  })
}

export const initSelects = (scope: ParentNode): void => {
  for (const root of queryScope(scope, '[data-ui-select]')) bindSelects(root)
}

export const runtimeController: LumenRuntimeController = {
  init: initSelects,
  outside: { selector: '[data-ui-select][data-ui-bound="true"]', close: closeSelect }
}
