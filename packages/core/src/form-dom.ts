// Internal DOM helpers shared by the form modules. Not a public entry: forms.ts, dialog-form.ts and
// form-controller.ts expose what adapters and applications need.

export type NativeFormControl = HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement

export const fieldRootSelector = '[data-ui-field], .ui-field, lumen-field'
export const fieldErrorSelector = '[data-ui-field-error], .ui-field__error, lumen-field-error'
export const errorSummarySelector = '[data-ui-error-summary]'

const htmlNamespace = 'http://www.w3.org/1999/xhtml'

/** Brand checks instead of `instanceof`, so controls from another realm still count. */
export const isFormElement = (target: unknown): target is Element => {
  try {
    return typeof target === 'object' && target !== null && Element.prototype.matches.call(target, '*')
  } catch {
    return false
  }
}

export const isFormHtmlElement = (target: unknown): target is HTMLElement =>
  isFormElement(target) && target.namespaceURI === htmlNamespace && 'focus' in target

export const isNativeFormControl = (target: unknown): target is NativeFormControl =>
  isFormHtmlElement(target) && target.matches('input, select, textarea')

export const isPromiseLike = (value: unknown): value is PromiseLike<unknown> =>
  typeof value === 'object' && value !== null && 'then' in value && typeof value.then === 'function'

const isIdRoot = (node: Node): node is Document | DocumentFragment => node.nodeType === 9 || node.nodeType === 11

/** Finds an ID in the form's own tree, so a form inside a shadow root links to its own controls. */
export const findInFormTree = (reference: Element, id: string): Element | null => {
  if (!id) return null

  const root = reference.getRootNode()

  if (isIdRoot(root)) return root.getElementById(id)

  // A detached tree has no ID lookup of its own.
  return isFormElement(root) ? ([...root.querySelectorAll('[id]')].find(element => element.id === id) ?? null) : null
}

/** Whether a control submits with the form, or an element without a form owner sits inside it. */
export const belongsToForm = (form: HTMLFormElement, element: HTMLElement): boolean =>
  isNativeFormControl(element) ? element.form === form : form.contains(element)

const isInput = (control: NativeFormControl): control is HTMLInputElement => control.localName === 'input'
const isSelect = (control: NativeFormControl): control is HTMLSelectElement => control.localName === 'select'

/** The radios or checkboxes that share a control's name, or only the control itself. */
export const readControlGroup = (control: NativeFormControl): NativeFormControl[] => {
  if (!isInput(control) || !control.name || !control.form) return [control]
  if (control.type !== 'radio' && control.type !== 'checkbox') return [control]

  return [...control.form.elements].filter(
    (element): element is HTMLInputElement =>
      isNativeFormControl(element) && isInput(element) && element.type === control.type && element.name === control.name
  )
}

/** A comparison key for what a control currently submits. Compare it in memory only; never log or store it. */
export const readControlState = (control: NativeFormControl): string => {
  if (isSelect(control)) return JSON.stringify(Array.from(control.selectedOptions, option => option.value))

  if (!isInput(control)) return control.value

  if (control.type === 'radio' || control.type === 'checkbox') {
    return JSON.stringify(readControlGroup(control).map(item => 'checked' in item && item.checked))
  }

  if (control.type === 'file') {
    return JSON.stringify(Array.from(control.files ?? [], file => [file.name, file.size, file.lastModified]))
  }

  return control.value
}

/** Capture each named selection group once, even when it has many members. */
export const snapshotFormControls = (form: HTMLFormElement): Map<NativeFormControl, string> => {
  const snapshot = new Map<NativeFormControl, string>()
  const groups = new Map<string, HTMLInputElement[]>()
  for (const control of form.elements) {
    if (!isNativeFormControl(control)) continue
    if (isInput(control) && control.name && (control.type === 'radio' || control.type === 'checkbox')) {
      const key = `${control.type}:${control.name}`
      const group = groups.get(key)
      if (group) group.push(control)
      else groups.set(key, [control])
    } else {
      snapshot.set(control, readControlState(control))
    }
  }
  for (const group of groups.values()) {
    const state = JSON.stringify(group.map(control => control.checked))
    for (const control of group) snapshot.set(control, state)
  }
  return snapshot
}

interface ReturnedError {
  message: string
  state: string
}

// Errors the application or server returned, with the control state they were returned for. A
// message such as "That email is taken" stays true until that value changes.
const returnedErrors = new WeakMap<Element, ReturnedError>()

export const holdReturnedError = (control: NativeFormControl, message: string): void => {
  returnedErrors.set(control, { message, state: readControlState(control) })
}

export const releaseReturnedError = (control: Element): void => {
  returnedErrors.delete(control)
}

export const hasReturnedError = (control: Element): boolean => returnedErrors.has(control)

/** The returned message, while it still describes the control's current value. */
export const readReturnedError = (control: NativeFormControl): string | undefined => {
  const error = returnedErrors.get(control)

  return error?.state === readControlState(control) ? error.message : undefined
}
