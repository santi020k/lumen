export interface LumenComboboxController {
  close: () => void
  /** Keep the current markup when another controller has already taken over the field. */
  destroy: (options?: { preserveDOM?: boolean }) => void
}

export const lumenComboboxModes = ['text', 'select'] as const

/**
 * `text` keeps free text: the field submits what it shows, and choosing an option writes the
 * option's value. `select` makes the field choose an option: it shows the option's label, a hidden
 * input submits its value, and typed text reverts when the list closes.
 */
export type LumenComboboxMode = (typeof lumenComboboxModes)[number]

/** Anything but `select` keeps free text. */
export const resolveLumenComboboxMode = (value: unknown): LumenComboboxMode => (value === 'select' ? 'select' : 'text')

/** The hidden input that carries the chosen value in select mode. */
export const lumenComboboxValueSelector = 'input[type="hidden"][data-ui-combobox-value]'

// Optional parts, looked up when used so they can arrive after the controller starts.
const clearSelector = '[data-ui-combobox-clear]'
const emptySelector = '[data-ui-combobox-empty]'
const statusSelector = '[data-ui-combobox-status]'
const announcementDelay = 200

// Hidden inputs have no separate defaultValue. Keep it across controller rebinds.
const choices = new WeakMap<HTMLInputElement, { initialValue: string; disabledByField: boolean }>()

const syncSubmission = (field: HTMLInputElement, choice: HTMLInputElement): void => {
  let state = choices.get(choice)

  if (!state) {
    state = { initialValue: choice.value, disabledByField: field.disabled }
    choices.set(choice, state)
  }

  // Leave a separately disabled submission control alone.
  if (choice.disabled && !state.disabledByField) return

  state.disabledByField = field.disabled

  if (choice.disabled !== field.disabled) choice.disabled = field.disabled
}

let nextId = 0

const ignoresKeyboard = (event: KeyboardEvent, composing: boolean): boolean =>
  event.defaultPrevented || event.isComposing || composing || event.altKey || event.ctrlKey || event.metaKey

const filterOption = (
  item: HTMLElement,
  query: string,
  filterHidden: Set<HTMLElement>,
  writeHidden: (item: HTMLElement, hidden: boolean) => void
): void => {
  const label = item.textContent.trim().toLowerCase()
  const value = item.dataset.value?.toLowerCase() ?? ''
  const hidden = Boolean(query) && !label.includes(query) && !value.includes(query)

  if (hidden && !item.hidden) {
    writeHidden(item, true)
  } else if (!hidden && filterHidden.has(item)) {
    writeHidden(item, false)
  }
}

/**
 * Editable combobox. A hidden `input[data-ui-combobox-value]` inside the root turns on select mode:
 * the field shows the chosen option's label, the hidden input holds and submits its value, typed
 * text reverts when the list closes, and emptying the text clears the value. Select mode dispatches
 * `input` and `change` from the hidden input; text mode dispatches them from the field.
 *
 * An optional `[data-ui-combobox-clear]` button, shown while an editable field has text,
 * empties the field or the choice and returns focus to the input. A `[data-ui-combobox-empty]`
 * popup shows its `data-message` in place of the list while a typed query matches no option.
 * With a separate `[data-ui-combobox-status]`, only that live region announces the message.
 */
export const createLumenComboboxController = (root: HTMLElement): LumenComboboxController => {
  const input = root.querySelector<HTMLInputElement>('input[role="combobox"]')
  const list = root.querySelector<HTMLElement>('[role="listbox"]')
  const valueInput = root.querySelector<HTMLInputElement>(lumenComboboxValueSelector)
  const document = root.ownerDocument
  const view = document.defaultView

  if (!input || !list || !view) return { close: () => undefined, destroy: () => undefined }

  const abort = new view.AbortController()
  const { signal } = abort
  let active: HTMLElement | undefined
  let composing = false
  let filtering = false
  let destroyed = false
  // Open from focus or typing until closed. The list itself stays hidden while the no-match status shows.
  let expanded = false
  // Keep the user's query while the options or choice change.
  let edited = false
  const filterHidden = new Set<HTMLElement>()
  let resetTimer: ReturnType<typeof view.setTimeout> | undefined
  let announcementTimer: ReturnType<typeof view.setTimeout> | undefined
  const eventRoot = root.getRootNode()
  const observerRef: { current?: MutationObserver } = {}

  const preserveVisibility = (records: MutationRecord[]): void => {
    for (const record of records) {
      if (record.attributeName === 'hidden') {
        for (const option of filterHidden) if (option === record.target) filterHidden.delete(option)
      }
    }

    for (const option of filterHidden) {
      if (!list.contains(option)) {
        option.hidden = false

        filterHidden.delete(option)
      }
    }
  }

  if (!list.id) list.id = `ui-combobox-list-${++nextId}`

  input.setAttribute('aria-controls', list.id)

  input.setAttribute('aria-autocomplete', 'list')

  const items = (): HTMLElement[] => [...list.querySelectorAll<HTMLElement>('[role="option"]')]
  const editable = (): boolean => !input.matches(':disabled') && !input.readOnly

  const available = (item: HTMLElement): boolean =>
    !item.hidden && !item.matches(':disabled, [disabled]') && item.getAttribute('aria-disabled') !== 'true'

  const activate = (item?: HTMLElement): void => {
    active = item

    for (const option of items()) option.setAttribute('aria-selected', String(option === item))

    if (item) {
      if (!item.id) item.id = `ui-combobox-option-${++nextId}`

      input.setAttribute('aria-activedescendant', item.id)
    } else {
      input.removeAttribute('aria-activedescendant')
    }
  }

  const flushVisibility = (): void => {
    preserveVisibility(observerRef.current?.takeRecords() ?? [])
  }

  const writeHidden = (item: HTMLElement, hidden: boolean): void => {
    flushVisibility()

    if (hidden) filterHidden.add(item)
    else filterHidden.delete(item)

    item.hidden = hidden

    preserveVisibility(observerRef.current?.takeRecords().slice(1) ?? [])
  }

  const optionValue = (item: HTMLElement): string => item.dataset.value ?? item.textContent.trim()

  /** The chosen option's label, or the value itself when no option carries it. */
  const chosenText = (value: string): string => {
    if (!value) return ''

    const option = items().find(item => optionValue(item) === value)

    return option ? option.textContent.trim() : value
  }

  const syncText = (): void => {
    if (!valueInput) return

    const text = chosenText(valueInput.value)

    if (input.value !== text) input.value = text
  }

  const commitValue = (value: string): void => {
    if (valueInput?.value === value) return

    const target = valueInput ?? input

    target.value = value

    target.dispatchEvent(new view.Event('input', { bubbles: true }))

    target.dispatchEvent(new view.Event('change', { bubbles: true }))
  }

  const clearFilter = (): void => {
    filtering = false

    for (const option of [...filterHidden]) writeHidden(option, false)
  }

  // Give the input's collapsed state and the last keystroke time to be announced first.
  // Keep the visible popup synchronous, including for markup that uses it as the status.
  const announceEmpty = (popup: HTMLElement, text: string): void => {
    const status = root.querySelector<HTMLElement>(statusSelector)
    if (!status) return

    view.clearTimeout(announcementTimer)
    if (status.textContent === text) return
    status.textContent = ''
    if (!text || composing) return

    announcementTimer = view.setTimeout(() => {
      if (status.isConnected && root.contains(status) && root.contains(popup) && popup.textContent === text) {
        status.textContent = text
      }
    }, announcementDelay)
  }

  const renderPopup = (): void => {
    const popup = root.querySelector<HTMLElement>(emptySelector)
    const message = popup?.dataset.message?.trim() ?? ''

    const noMatch =
      expanded && message !== '' && filtering && input.value.trim() !== '' && !items().some(item => !item.hidden)

    const listOpen = expanded && !noMatch

    input.setAttribute('aria-expanded', String(listOpen))

    if (list.hidden === listOpen) list.hidden = !listOpen

    list.dataset.state = listOpen ? 'open' : 'closed'

    if (!popup) return

    const state = noMatch ? 'open' : 'closed'
    const text = noMatch ? message : ''

    if (popup.dataset.state !== state) popup.dataset.state = state

    if (popup.textContent !== text) popup.textContent = text

    announceEmpty(popup, text)
  }

  // Server markup renders the clear button hidden, so it appears only where this controller runs.
  const syncClear = (): void => {
    const button = root.querySelector<HTMLElement>(clearSelector)
    const hidden = destroyed || !editable() || input.value === ''

    if (button && button.hidden !== hidden) button.hidden = hidden
  }

  const close = (): void => {
    expanded = false

    renderPopup()

    activate()

    if (valueInput) {
      // Select mode: emptied text clears the choice; any other typed text reverts to the chosen label.
      if (edited && !input.value.trim()) commitValue('')

      edited = false

      clearFilter()

      syncText()
    }

    syncClear()
  }

  const refresh = (): void => {
    flushVisibility()

    if (valueInput) syncSubmission(input, valueInput)

    const query = input.value.trim().toLowerCase()

    for (const item of items()) {
      item.tabIndex = -1

      if (!item.id) item.id = `ui-combobox-option-${++nextId}`

      if (filtering) filterOption(item, query, filterHidden, writeHidden)
    }

    if (active && (!list.contains(active) || !available(active))) activate()

    if (!editable()) {
      close()

      return
    }

    if (!edited && !composing) syncText()

    renderPopup()

    syncClear()
  }

  const open = (): void => {
    if (!editable()) return

    expanded = true

    refresh()
  }

  const select = (item: HTMLElement): void => {
    if (!editable() || !list.contains(item) || !available(item)) return

    commitValue(optionValue(item))

    edited = false

    input.focus({ preventScroll: true })

    close()
  }

  const clear = (): void => {
    if (!editable()) return

    if (valueInput || input.value !== '') commitValue('')

    edited = false

    input.focus({ preventScroll: true })

    close()
  }

  const navigate = (key: string): void => {
    open()

    const options = items().filter(available)
    const index = active ? options.indexOf(active) : -1
    let next = (index + 1) % options.length

    if (key === 'ArrowUp') {
      next = index < 0 ? options.length - 1 : (index - 1 + options.length) % options.length
    }

    activate(options[next])

    if (typeof active?.scrollIntoView === 'function') active.scrollIntoView({ block: 'nearest' })
  }

  const keydown = (event: KeyboardEvent): void => {
    if (ignoresKeyboard(event, composing) || !editable()) return

    if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
      event.preventDefault()

      navigate(event.key)

      return
    }

    switch (event.key) {
      case 'Escape':
        if (!expanded) return

        event.preventDefault()

        input.focus({ preventScroll: true })

        close()

        break

      case 'Enter':
        if (!expanded) return

        if (!active) {
          // Select mode reverts typed text first, so a form submitted by this Enter sends the shown choice.
          if (valueInput) close()

          return
        }

        event.preventDefault()

        select(active)

        break
    }
  }

  const optionFromEvent = (event: Event): HTMLElement | undefined =>
    items().find(option => event.composedPath().includes(option))

  refresh()

  close()

  input.addEventListener('focus', open, { signal })

  input.addEventListener(
    'compositionstart',
    () => {
      composing = true
      view.clearTimeout(announcementTimer)
    },
    { signal }
  )

  const edit = (): void => {
    if (composing) return

    filtering = true

    edited = true

    activate()

    open()
  }

  input.addEventListener(
    'compositionend',
    () => {
      composing = false

      edit()
    },
    { signal }
  )

  input.addEventListener('input', edit, { signal })

  input.addEventListener('keydown', keydown, { signal })

  eventRoot.addEventListener(
    'reset',
    event => {
      if (event.target !== input.form) return

      view.clearTimeout(resetTimer)

      resetTimer = view.setTimeout(() => {
        if (destroyed || event.defaultPrevented || !input.isConnected) return

        composing = false

        filtering = true

        edited = false

        if (valueInput) valueInput.value = choices.get(valueInput)?.initialValue ?? ''

        close()

        refresh()
      })
    },
    { capture: true, signal }
  )

  list.addEventListener(
    'pointerdown',
    event => {
      if (optionFromEvent(event)) event.preventDefault()
    },
    { signal }
  )

  list.addEventListener(
    'click',
    event => {
      if (event.defaultPrevented) return

      const option = optionFromEvent(event)

      if (option) {
        event.preventDefault()

        select(option)
      }
    },
    { signal }
  )

  const fromClearButton = (event: Event): boolean => {
    const button = root.querySelector(clearSelector)

    return button !== null && event.composedPath().includes(button)
  }

  root.addEventListener(
    'keydown',
    event => {
      if (event.key === 'Escape' && fromClearButton(event)) keydown(event)
    },
    { signal }
  )

  // Keeps focus in the input, as the options do.
  root.addEventListener(
    'mousedown',
    event => {
      if (fromClearButton(event)) event.preventDefault()
    },
    { signal }
  )

  root.addEventListener(
    'click',
    event => {
      if (!event.defaultPrevented && fromClearButton(event)) clear()
    },
    { signal }
  )

  const isNode = (target: EventTarget): target is Node => {
    try {
      view.Node.prototype.contains.call(target, null)

      return true
    } catch {
      return false
    }
  }

  root.addEventListener(
    'focusout',
    event => {
      if (!event.relatedTarget || !isNode(event.relatedTarget) || !root.contains(event.relatedTarget)) close()
    },
    { signal }
  )

  document.addEventListener(
    'pointerdown',
    event => {
      if (!event.composedPath().includes(root)) close()
    },
    { signal }
  )

  const observer = new view.MutationObserver(records => {
    preserveVisibility(records)

    if (!destroyed) refresh()
  })

  observerRef.current = observer

  observer.observe(list, {
    attributeFilter: ['disabled', 'aria-disabled', 'data-value', 'hidden'],
    attributes: true,
    characterData: true,
    childList: true,
    subtree: true
  })

  const disabledObserver = new view.MutationObserver(records => {
    if (records.some(record => record.target.nodeName === 'FIELDSET' && record.target.contains(input))) refresh()
  })

  disabledObserver.observe(eventRoot, { attributeFilter: ['disabled'], attributes: true, subtree: true })

  observer.observe(input, { attributeFilter: ['disabled', 'readonly'], attributes: true })

  // Setting a hidden input's value writes its attribute, so programmatic choices show their label.
  if (valueInput) observer.observe(valueInput, { attributeFilter: ['value', 'disabled'], attributes: true })

  return {
    close,
    destroy: options => {
      destroyed = true

      edited = false

      view.clearTimeout(resetTimer)

      view.clearTimeout(announcementTimer)

      abort.abort()

      if (!options?.preserveDOM) flushVisibility()

      observer.disconnect()

      disabledObserver.disconnect()

      if (options?.preserveDOM) {
        filterHidden.clear()
        return
      }

      for (const option of filterHidden) option.hidden = false

      filterHidden.clear()

      close()
    }
  }
}
