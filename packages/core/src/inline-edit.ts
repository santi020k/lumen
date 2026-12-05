/**
 * InlineEdit shares one behavior contract across Astro, Elements, and React. Read mode shows a value
 * and an Edit button; edit mode swaps them for a labelled field with Save and Cancel. Lumen validates
 * native constraints, trims what the user typed, and asks the host to accept a change through a
 * cancelable `ui:inline-edit-change` event. Persistence stays in the application.
 */
export type LumenInlineEditState = 'editing' | 'reading'

export interface LumenInlineEditLabels {
  cancel: string
  /** Edit button text. `{label}` becomes the field label. */
  edit: string
  save: string
  /** Polite announcement after a saved change. `{label}` becomes the field label. */
  saved: string
}

export const lumenInlineEditLabels: Readonly<LumenInlineEditLabels> = {
  cancel: 'Cancel',
  edit: 'Edit {label}',
  save: 'Save',
  saved: '{label} saved.'
}

/** Host attributes that override each label on `lumen-inline-edit`. Astro prefixes them with `data-ui-inline-edit-`. */
export const lumenInlineEditLabelAttributes = {
  cancel: 'cancel-label',
  edit: 'edit-label',
  save: 'save-label',
  saved: 'saved-label'
} as const satisfies Record<keyof LumenInlineEditLabels, string>

const lumenInlineEditLabelKeys = [
  'cancel',
  'edit',
  'save',
  'saved'
] as const satisfies readonly (keyof LumenInlineEditLabels)[]

export const resolveLumenInlineEditLabels = (
  labels: Partial<LumenInlineEditLabels> | undefined
): LumenInlineEditLabels => {
  const resolved = { ...lumenInlineEditLabels }

  for (const key of lumenInlineEditLabelKeys) {
    const label = labels?.[key]

    if (typeof label === 'string' && label.trim() !== '') resolved[key] = label
  }

  return resolved
}

/** Reads authored label attributes, such as `edit-label`, through the supplied accessor. */
export const readLumenInlineEditLabels = (read: (attribute: string) => string | null): LumenInlineEditLabels => {
  const authored: Partial<LumenInlineEditLabels> = {}

  for (const key of lumenInlineEditLabelKeys) {
    const value = read(lumenInlineEditLabelAttributes[key])

    if (value !== null) authored[key] = value
  }

  return resolveLumenInlineEditLabels(authored)
}

/** Replaces every `{label}` in a label template. A template without the token is used as written. */
export const formatLumenInlineEditLabel = (template: string, label: string): string =>
  template.split('{label}').join(label)

/** The value Lumen validates and saves: the typed text without surrounding whitespace. */
export const normalizeLumenInlineEditValue = (value: unknown): string => (typeof value === 'string' ? value.trim() : '')

export const lumenInlineEditChangeEvent = 'ui:inline-edit-change'

export interface LumenInlineEditChangeDetail {
  /** The field's `name`, or an empty string. */
  name: string
  previousValue: string
  /**
   * Restores `previousValue` after the editor closed, for example when the request that saves `value`
   * fails. It does nothing once a later save replaced `value`. To reject a value while the listener
   * runs, call `preventDefault()` instead.
   */
  revert: () => void
  value: string
}

export type LumenInlineEditControl = HTMLInputElement | HTMLTextAreaElement

/** Each validity flag and the `data-error-*` attribute whose text replaces the browser's message for it. */
const validityMessageAttributes = [
  ['valueMissing', 'data-error-required'],
  ['typeMismatch', 'data-error-type'],
  ['patternMismatch', 'data-error-pattern'],
  ['tooShort', 'data-error-too-short'],
  ['tooLong', 'data-error-too-long'],
  ['rangeUnderflow', 'data-error-min'],
  ['rangeOverflow', 'data-error-max'],
  ['stepMismatch', 'data-error-step'],
  ['badInput', 'data-error-bad-input'],
  ['customError', 'data-error-custom']
] as const

/**
 * The message for an invalid control. A `data-error-*` attribute on the control, then on the InlineEdit
 * root, replaces the browser's message for that validity flag, as in Lumen form workflows.
 */
export const getLumenInlineEditValidationMessage = (control: LumenInlineEditControl, root?: Element | null): string => {
  for (const [flag, attribute] of validityMessageAttributes) {
    if (!control.validity[flag]) continue

    return control.getAttribute(attribute) ?? root?.getAttribute(attribute) ?? control.validationMessage
  }

  return control.validationMessage
}

export interface LumenInlineEditControllerOptions {
  /** Called after the editor opens or closes. Useful when the host owns the controller. */
  onStateChange?: (state: LumenInlineEditState) => void
}

export interface LumenInlineEditController {
  /**
   * Restores the committed value and closes the editor. Focus returns to Edit when it was in the editor
   * or on no element; focus elsewhere on the page stays put.
   */
  cancel: () => void
  /** Removes listeners and restores the server-rendered read view, with Edit hidden again. */
  destroy: () => void
  /** Opens the editor with the committed value and focuses the field. */
  open: () => void
  /**
   * Validates, then dispatches `ui:inline-edit-change` when the value changed. Returns `true` when the
   * editor closed, and `false` when it stays open because the value is invalid or a listener called
   * `preventDefault()`.
   */
  save: () => boolean
  /** Replaces the committed value without an event, for example to undo or revert a failed request. */
  setValue: (value: string) => void
  readonly state: LumenInlineEditState
  readonly value: string
}

const isTextControl = (element: Element | undefined): element is LumenInlineEditControl =>
  element?.namespaceURI === 'http://www.w3.org/1999/xhtml' &&
  (element.localName === 'input' || element.localName === 'textarea')

const inertController = (): LumenInlineEditController => ({
  cancel: () => undefined,
  destroy: () => undefined,
  open: () => undefined,
  save: () => false,
  setValue: () => undefined,
  state: 'reading',
  value: ''
})

/**
 * Enhances `[data-ui-inline-edit]` markup. The server renders the value as text with the Edit button
 * and editor hidden, so pages without JavaScript stay readable; the controller reveals Edit.
 */
export const createLumenInlineEditController = (
  root: HTMLElement,
  options: LumenInlineEditControllerOptions = {}
): LumenInlineEditController => {
  const owned = (slot: string): HTMLElement | undefined =>
    Array.from(root.querySelectorAll<HTMLElement>(`[data-slot="${slot}"]`)).find(
      element => element.closest('[data-ui-inline-edit]') === root
    )

  const control = owned('inline-edit-control')
  const trigger = owned('inline-edit-trigger')
  const view = owned('inline-edit-view')
  const editor = owned('inline-edit-editor')

  if (!isTextControl(control) || !trigger || !view || !editor) return inertController()

  const valueElement = owned('inline-edit-value')
  const error = owned('inline-edit-error')
  const status = owned('inline-edit-status')
  const abort = new AbortController()
  const { signal } = abort
  const multiline = control.localName === 'textarea'
  let committed = control.value
  let state: LumenInlineEditState = 'reading'
  let destroyed = false

  const labelText = (): string => owned('inline-edit-label')?.textContent.trim() ?? ''

  const savedMessage = (): string => {
    const template =
      root.getAttribute(lumenInlineEditLabelAttributes.saved) ??
      root.getAttribute(`data-ui-inline-edit-${lumenInlineEditLabelAttributes.saved}`)

    return formatLumenInlineEditLabel(resolveLumenInlineEditLabels({ saved: template ?? '' }).saved, labelText())
  }

  const announce = (message: string): void => {
    if (status) status.textContent = message
  }

  const renderValue = (value: string): void => {
    if (!valueElement) return

    valueElement.textContent = value || control.placeholder

    if (value) delete valueElement.dataset.empty
    else valueElement.dataset.empty = ''
  }

  const setError = (message: string): void => {
    if (error) {
      error.textContent = message

      error.hidden = message === ''
    }

    if (message) {
      control.setAttribute('aria-invalid', 'true')

      editor.dataset.invalid = 'true'
    } else {
      control.removeAttribute('aria-invalid')

      delete editor.dataset.invalid
    }
  }

  const render = (): void => {
    const editing = state === 'editing'

    root.dataset.state = state

    view.hidden = editing

    editor.hidden = !editing

    trigger.hidden = false
  }

  const close = (): void => {
    const { activeElement, body } = root.ownerDocument
    // Safari leaves a pressed button unfocused, so an empty focus also came from the editor. Focus
    // elsewhere on the page, such as a host's Undo button, stays where it is.
    const returnFocus = !activeElement || activeElement === body || editor.contains(activeElement)

    state = 'reading'

    setError('')

    render()

    if (returnFocus) trigger.focus()

    options.onStateChange?.(state)
  }

  const open = (): void => {
    if (destroyed || state === 'editing') return

    control.value = committed

    setError('')

    announce('')

    state = 'editing'

    render()

    control.focus()

    if (multiline) control.setSelectionRange(control.value.length, control.value.length)
    else control.select()

    options.onStateChange?.(state)
  }

  const cancel = (): void => {
    if (destroyed || state !== 'editing') return

    control.value = committed

    close()
  }

  const reportInvalid = (): void => {
    const message = getLumenInlineEditValidationMessage(control, root)

    setError(message)

    // Moving focus reads the field and its error; a field that already has focus needs the status.
    if (root.ownerDocument.activeElement === control) announce(message)
    else control.focus()
  }

  const setValue = (value: string): void => {
    if (destroyed) return

    committed = typeof value === 'string' ? value : ''

    renderValue(committed)

    // An open editor keeps the user's draft; Cancel restores the new value.
    if (state !== 'editing') control.value = committed
  }

  const save = (): boolean => {
    if (destroyed || state !== 'editing') return false

    const next = normalizeLumenInlineEditValue(control.value)

    if (control.value !== next) control.value = next

    if (!control.checkValidity()) {
      reportInvalid()

      return false
    }

    if (next === committed) {
      close()

      return true
    }

    const EventConstructor = root.ownerDocument.defaultView?.CustomEvent ?? CustomEvent
    const previousValue = committed

    const detail: LumenInlineEditChangeDetail = {
      name: control.name,
      previousValue,
      revert: () => {
        if (committed === next) setValue(previousValue)
      },
      value: next
    }

    const accepted = root.dispatchEvent(
      new EventConstructor<LumenInlineEditChangeDetail>(lumenInlineEditChangeEvent, {
        bubbles: true,
        cancelable: true,
        detail
      })
    )

    if (destroyed || state !== 'editing') return false

    if (!accepted) {
      // A listener may explain the rejection with `setCustomValidity()`; otherwise keep the field open.
      if (control.validity.valid) control.focus()
      else reportInvalid()

      return false
    }

    committed = next

    renderValue(next)

    close()

    announce(savedMessage())

    return true
  }

  trigger.addEventListener('click', open, { signal })

  owned('inline-edit-save')?.addEventListener(
    'click',
    () => {
      save()
    },
    { signal }
  )

  owned('inline-edit-cancel')?.addEventListener('click', cancel, { signal })

  control.addEventListener(
    'input',
    () => {
      if (control.getAttribute('aria-invalid') === 'true') setError('')
    },
    { signal }
  )

  editor.addEventListener(
    'keydown',
    event => {
      if (state !== 'editing' || event.isComposing) return

      if (event.key === 'Escape') {
        // Escape closes only the editor, not a dialog or popover around it.
        event.preventDefault()

        event.stopPropagation()

        cancel()

        return
      }

      if (event.key !== 'Enter' || event.target !== control) return

      // A multiline field keeps Enter for new lines; Control or Command with Enter saves.
      if (multiline && !event.ctrlKey && !event.metaKey) return

      event.preventDefault()

      save()
    },
    { signal }
  )

  render()

  return {
    cancel,
    destroy: () => {
      if (destroyed) return

      destroyed = true

      abort.abort()

      control.value = committed

      setError('')

      state = 'reading'

      view.hidden = false

      editor.hidden = true

      trigger.hidden = true

      root.dataset.state = state
    },
    open,
    save,
    setValue,
    get state() {
      return state
    },
    get value() {
      return committed
    }
  }
}
