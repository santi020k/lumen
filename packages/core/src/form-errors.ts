// Internal helpers behind the page and dialog form controllers: reading errors, showing them in an
// ErrorSummary and on their fields, and running a submission. Public parts are exported again from
// dialog-form.ts and form-controller.ts.

import { setLumenButtonLoading } from './button-loading.js'
import {
  belongsToForm,
  errorSummarySelector,
  fieldErrorSelector,
  fieldRootSelector,
  findInFormTree,
  hasReturnedError,
  holdReturnedError,
  isFormHtmlElement,
  isNativeFormControl,
  type NativeFormControl,
  readControlGroup,
  releaseReturnedError
} from './form-dom.js'
import { readControlMessage, readControlReport, readValidityReport } from './form-messages.js'
import {
  getLumenErrorSummaryMessage,
  type LumenFieldError,
  type LumenFormErrorInput,
  type LumenFormErrors,
  normalizeLumenFormErrors,
  setLumenFieldValidity
} from './forms.js'

export const emptyFormErrors = (): LumenFormErrors => ({ fields: [], form: [] })

/** Default message a form shows when its submission throws or rejects. */
export const lumenFormFailureMessage = 'Something went wrong. Try again.'

export const hasFormErrors = (errors: LumenFormErrors): boolean => errors.fields.length > 0 || errors.form.length > 0

/** A native control, or a form-associated custom element that exposes the same validity surface. */
interface ConstraintControl extends HTMLElement {
  readonly validationMessage: string
  readonly validity: ValidityState
  readonly willValidate: boolean
}

const isConstraintControl = (value: unknown): value is ConstraintControl =>
  isFormHtmlElement(value) &&
  'validity' in value &&
  typeof value.validity === 'object' &&
  value.validity !== null &&
  'willValidate' in value &&
  typeof value.willValidate === 'boolean' &&
  'validationMessage' in value &&
  typeof value.validationMessage === 'string'

const controlName = (control: Element): string => control.getAttribute('name') || control.id

/**
 * The control an error names. A control without a `name` inside a named form-associated element, such
 * as the native input a custom element wraps, reports through that element even when it has its own
 * ID. Elsewhere an ID is enough; a control with neither reports nothing.
 */
const resolveReportedControl = (control: ConstraintControl, form: HTMLFormElement): ConstraintControl | undefined => {
  if (control.getAttribute('name')) return control

  // Only a custom element wraps a control this way; a fieldset is a constraint group, not the control.
  for (let parent = control.parentElement; parent && parent !== form; parent = parent.parentElement) {
    if (!parent.localName.includes('-') || !isConstraintControl(parent)) continue

    if (controlName(parent)) return parent

    break
  }

  return control.id ? control : undefined
}

const unlabelledSelector = '[aria-hidden="true"], button, input, select, textarea'

const readLabelText = (node: Node): string => {
  if (node.nodeType === Node.TEXT_NODE) return node.textContent ?? ''

  if (isFormHtmlElement(node) && node.matches(unlabelledSelector)) return ''

  return Array.from(node.childNodes, readLabelText).join('')
}

const readControlLabel = (control: NativeFormControl): string => {
  // An option's label names the option; its legend names the question.
  const source =
    control.type === 'radio' ? control.closest('fieldset')?.querySelector(':scope > legend') : control.labels?.[0]

  const label = (source ? readLabelText(source) : (control.getAttribute('aria-label') ?? ''))
    .split(/\s+/)
    .filter(Boolean)
    .join(' ')

  return label.endsWith(':') ? label.slice(0, -1) : label
}

/**
 * The label an error needs in an ErrorSummary. A message any field could have, such as the browser's
 * "Please fill out this field", doesn't say which field it means once it leaves the field.
 */
const readErrorLabel = (control: ConstraintControl, generic: boolean): string =>
  generic && isNativeFormControl(control) ? readControlLabel(control) : ''

/** One invalid control as a form error, reported through `reported`. */
const readControlError = (
  control: ConstraintControl,
  reported: ConstraintControl,
  controlId: string
): LumenFieldError => {
  const { generic, message } = readValidityReport(control, reported)
  const label = readErrorLabel(control, generic)

  return { ...(controlId ? { controlId } : {}), ...(label ? { label } : {}), message, name: controlName(reported) }
}

/**
 * Reads the invalid controls of a form, or of `controls` when given, as Lumen form errors in document
 * order. Native controls and form-associated custom elements count; an unnamed control reports
 * through the named form-associated element that wraps it, or not at all. Messages prefer the
 * `data-error-*` attributes Form uses, on the control, its Field or the form, and a radio group or a
 * wrapped control reports once.
 */
export const readLumenFormValidationErrors = (form: HTMLFormElement, controls?: Iterable<unknown>): LumenFormErrors => {
  const fields: LumenFieldError[] = []
  const names = new Set<string>()

  for (const control of controls ?? form.elements) {
    if (!isConstraintControl(control) || !control.willValidate || control.validity.valid) continue

    const reported = resolveReportedControl(control, form)
    const name = reported ? controlName(reported) : ''

    if (!reported || !name || names.has(name)) continue

    names.add(name)

    fields.push(readControlError(control, reported, reported.id))
  }

  return normalizeLumenFormErrors(fields)
}

const readSummary = (form: HTMLFormElement): HTMLElement | null => {
  const summary = form.querySelector(errorSummarySelector)

  return isFormHtmlElement(summary) ? summary : null
}

/** The form's ErrorSummary while it shows something. */
export const readVisibleSummary = (form: HTMLFormElement): HTMLElement | null => {
  const summary = form.querySelector(`${errorSummarySelector}:not([hidden])`)

  return isFormHtmlElement(summary) ? summary : null
}

/**
 * Returns what should take focus after a failed submit: the form's visible ErrorSummary when there is
 * a form-level message, because only the summary shows it. Otherwise the first error's control inside
 * the form that can take focus, else the visible ErrorSummary, else null.
 */
export const resolveLumenFormErrorFocusTarget = (
  form: HTMLFormElement,
  errors: LumenFormErrors
): HTMLElement | null => {
  const summary = readVisibleSummary(form)

  if (summary && errors.form.length) return summary

  for (const error of errors.fields) {
    if (!error.controlId) continue

    const control = findInFormTree(form, error.controlId)

    if (isFormHtmlElement(control) && belongsToForm(form, control) && !control.matches(':disabled')) return control
  }

  return summary
}

interface SummaryItem {
  controlId?: string
  label?: string
  message: string
}

/** Writes errors into the form's ErrorSummary, linking each field error to its control. */
export const renderFormErrors = (form: HTMLFormElement, errors: LumenFormErrors): void => {
  const summary = readSummary(form)

  if (!summary) return

  const document = summary.ownerDocument
  const items: SummaryItem[] = [...errors.form.map(message => ({ message })), ...errors.fields]
  let list = summary.querySelector(':scope > ul')

  if (!list) {
    list = document.createElement('ul')

    summary.append(list)
  }

  list.replaceChildren(
    ...items.map(item => {
      const entry = document.createElement('li')

      if (item.controlId) {
        const link = document.createElement('a')

        link.setAttribute('href', `#${item.controlId}`)

        link.textContent = getLumenErrorSummaryMessage(item)

        entry.append(link)
      } else {
        entry.textContent = getLumenErrorSummaryMessage(item)
      }

      return entry
    })
  )

  summary.hidden = items.length === 0
}

/** Updates or removes a control's entry in the ErrorSummary after its own error changed. */
export const syncSummaryEntry = (form: HTMLFormElement, control: NativeFormControl): void => {
  const summary = readVisibleSummary(form)

  if (!summary) return

  const ids = new Set<string>()

  // A custom element reports its wrapped input under its own ID.
  for (let element: Element | null = control; element && element !== form; element = element.parentElement) {
    if (element.id && (element === control || element.localName.includes('-'))) ids.add(element.id)
  }

  const { generic, message } = readControlReport(control)
  const text = message && getLumenErrorSummaryMessage({ label: readErrorLabel(control, generic), message })

  for (const link of summary.querySelectorAll('a[href^="#"]')) {
    if (!ids.has(link.getAttribute('href')?.slice(1) ?? '')) continue

    if (text) link.textContent = text
    else (link.closest('li') ?? link).remove()
  }

  summary.hidden = summary.querySelector('li') === null
}

/** Takes down the entries of errors that no control carried, once the form's validator dropped them. */
export const dropSummaryErrors = (form: HTMLFormElement, errors: LumenFormErrors): void => {
  const summary = readVisibleSummary(form)

  if (!summary) return

  const messages = new Set(errors.form)
  const fieldMessages = new Set(errors.fields.map(getLumenErrorSummaryMessage))

  for (const entry of summary.querySelectorAll('li')) {
    const text = entry.textContent ?? ''

    // A field's own entry can repeat a form message; its link tells them apart.
    if (fieldMessages.has(text) || (messages.has(text) && !entry.querySelector('a'))) entry.remove()
  }

  summary.hidden = summary.querySelector('li') === null
}

const generatedControlId = 'lumen-control'
let generatedControlCount = 0

/** Gives a control an ID when it has none, so an ErrorSummary entry can link to it. */
const ensureControlId = (control: HTMLElement): string => {
  while (!control.id) {
    const id = `${generatedControlId}-${++generatedControlCount}`

    if (!findInFormTree(control, id)) control.id = id
  }

  return control.id
}

/** The ID an ErrorSummary entry links to: the control's own, or the custom element's around it. */
const resolveSummaryTargetId = (control: NativeFormControl, form: HTMLFormElement): string => {
  if (control.id) return control.id

  for (let parent = control.parentElement; parent && parent !== form; parent = parent.parentElement) {
    if (parent.localName.includes('-') && parent.id && isConstraintControl(parent)) return parent.id
  }

  return ensureControlId(control)
}

/**
 * The control someone can see and edit for a named form element. A custom element answers with the
 * native control it wraps, and a hidden input that carries a formatted control's value answers with
 * the visible control of its Field.
 */
const resolveEditableControl = (element: HTMLElement, form: HTMLFormElement): HTMLElement => {
  if (isNativeFormControl(element) && element.type !== 'hidden') return element

  const root = isNativeFormControl(element) ? element.closest(fieldRootSelector) : element

  for (const control of root?.querySelectorAll('input, select, textarea') ?? []) {
    if (isNativeFormControl(control) && control.type !== 'hidden' && control.form === form) return control
  }

  return element
}

/** The editable controls an error names, in document order. */
export const resolveErrorControls = (form: HTMLFormElement, error: LumenFieldError): HTMLElement[] => {
  const target = error.controlId ? findInFormTree(form, error.controlId) : null
  const named = target ? [target] : [...form.elements].filter(element => element.getAttribute('name') === error.name)

  const controls = named
    .filter(isFormHtmlElement)
    .filter(element => belongsToForm(form, element))
    .map(element => resolveEditableControl(element, form))

  return [...new Set(controls)]
}

/**
 * The errors showing after a failed check, in document order: the invalid controls, and returned
 * errors that still describe their control's value.
 */
export const collectShownErrors = (
  form: HTMLFormElement,
  controls: readonly NativeFormControl[],
  invalidControls: readonly NativeFormControl[]
): LumenFormErrors => {
  const invalid = new Set(invalidControls)
  const listed = new Map<NativeFormControl, string>()
  const fields: LumenFieldError[] = []

  for (const control of controls) {
    const message = readControlMessage(control)

    if (!message || listed.get(control) === message) continue

    // Radios and checkboxes that share a name share one message.
    for (const item of readControlGroup(control)) listed.set(item, message)

    const controlId = resolveSummaryTargetId(control, form)

    fields.push(
      invalid.has(control) ? readControlError(control, control, controlId) : { controlId, message, name: control.name }
    )
  }

  return { fields, form: [] }
}

/**
 * Fills the `controlId` of errors that only name their field, so an ErrorSummary can link to it. A
 * control without an ID gets one. Returns `errors` itself when there is nothing to link.
 */
export const linkLumenFormErrors = (form: HTMLFormElement, errors: LumenFormErrors): LumenFormErrors => {
  let linked = false

  const fields = errors.fields.map(error => {
    if (error.controlId && findInFormTree(form, error.controlId)) return error

    const [control] = resolveErrorControls(form, error)

    if (!control) return error

    linked = true

    return { ...error, controlId: ensureControlId(control) }
  })

  return linked ? { fields, form: errors.form } : errors
}

/**
 * Marks the controls of returned field errors the way the Form workflow marks client validation
 * failures: `aria-invalid`, the Field's `data-invalid`, and the message in its FieldError. The marks
 * stay until the control's value changes or the next attempt starts. Returns the errors linked to
 * their controls, and those controls.
 */
export const markReturnedErrors = (
  form: HTMLFormElement,
  errors: LumenFormErrors
): { controls: HTMLElement[]; errors: LumenFormErrors } => {
  const marked = new Set<HTMLElement>()

  for (const error of errors.fields) {
    for (const control of resolveErrorControls(form, error)) {
      // The first message for a control stays; the summary lists every one.
      if (marked.has(control)) continue

      marked.add(control)

      if (isNativeFormControl(control)) {
        if (control.validity.valid) holdReturnedError(control, error.message)

        setLumenFieldValidity(control, true, error.message)
      } else {
        control.setAttribute('aria-invalid', 'true')

        control.dataset.uiValidationInvalid = 'true'
      }
    }
  }

  return { controls: [...marked], errors: linkLumenFormErrors(form, errors) }
}

/** Removes the marks {@link markReturnedErrors} set and the Form workflow hasn't already cleared. */
export const clearReturnedErrors = (controls: readonly HTMLElement[]): void => {
  for (const control of controls) {
    releaseReturnedError(control)

    if (control.dataset.uiValidationInvalid !== 'true') continue

    if (isNativeFormControl(control)) {
      setLumenFieldValidity(control, false)

      continue
    }

    control.removeAttribute('aria-invalid')

    delete control.dataset.uiValidationInvalid
  }
}

/** Removes every returned or adopted error still standing in a form, before its next attempt. */
export const clearStandingErrors = (form: HTMLFormElement): void => {
  const standing = [...form.elements].filter(isNativeFormControl).filter(hasReturnedError)

  // An error the page rendered has no validation mark yet; claim it so it clears like the others.
  for (const control of standing) control.dataset.uiValidationInvalid = 'true'

  clearReturnedErrors(standing)
}

/** Links the entries of a summary the page rendered, which knew the fields' names but not their IDs. */
const linkRenderedSummary = (form: HTMLFormElement): void => {
  for (const entry of readVisibleSummary(form)?.querySelectorAll('li[data-ui-error-name]') ?? []) {
    if (entry.querySelector('a')) continue

    const message = entry.textContent?.trim() ?? ''
    const [control] = resolveErrorControls(form, { message, name: entry.getAttribute('data-ui-error-name') ?? '' })

    if (!control) continue

    const link = entry.ownerDocument.createElement('a')

    link.setAttribute('href', `#${ensureControlId(control)}`)

    link.textContent = message

    entry.replaceChildren(link)
  }
}

/**
 * Takes over field errors the page rendered, such as after a server validated a POST, so each one
 * goes away when its value changes instead of staying beside a corrected value.
 */
export const adoptRenderedErrors = (form: HTMLFormElement, isShown: (control: Element) => boolean): void => {
  linkRenderedSummary(form)

  for (const control of form.elements) {
    if (!isNativeFormControl(control) || control.type === 'hidden' || hasReturnedError(control)) continue

    if (control.getAttribute('aria-invalid') === 'true' && control.validity.valid && isShown(control)) {
      holdReturnedError(control, readFieldErrorText(control))
    }
  }
}

const readFieldErrorText = (control: Element): string => {
  const field = control.closest(fieldRootSelector)
  const error = field?.querySelector(fieldErrorSelector)

  return error?.textContent?.trim() ?? ''
}

const closeControlSelector =
  '[data-ui-dialog-close], [data-ui-alert-dialog-close], [data-ui-drawer-close], [data-ui-sheet-close]'

const isSubmitControl = (element: HTMLElement): boolean => {
  if (element.localName === 'lumen-button') return element.getAttribute('type') === 'submit'

  if (element.localName !== 'button' && element.localName !== 'input') return false

  return 'type' in element && (element.type === 'submit' || element.type === 'image')
}

/**
 * Shows the pending state on the form's actions: submit buttons load, close controls disable.
 * Returns a function that restores exactly what it changed.
 */
export const markPendingActions = (form: HTMLFormElement): (() => void) => {
  const restores: (() => void)[] = []
  const candidates = new Set<HTMLElement>()

  for (const element of form.elements) if (isFormHtmlElement(element)) candidates.add(element)

  for (const element of form.querySelectorAll<HTMLElement>('lumen-button[type="submit"]')) candidates.add(element)

  for (const element of candidates) {
    if (!isSubmitControl(element)) continue

    if (element.localName === 'lumen-button') {
      if (element.hasAttribute('loading')) continue

      element.setAttribute('loading', '')

      restores.push(() => {
        element.removeAttribute('loading')
      })

      continue
    }

    if (element.getAttribute('aria-busy') === 'true') continue

    if (element.classList.contains('ui-button')) {
      setLumenButtonLoading(element, true)

      restores.push(() => {
        setLumenButtonLoading(element, false)
      })

      continue
    }

    if (element.hasAttribute('aria-disabled')) continue

    element.setAttribute('aria-disabled', 'true')

    restores.push(() => {
      element.removeAttribute('aria-disabled')
    })
  }

  for (const control of form.querySelectorAll<HTMLElement>(closeControlSelector)) {
    const button = control.localName === 'button' ? control : control.querySelector('button')

    if (!(button && 'disabled' in button) || button.disabled === true) continue

    button.disabled = true

    restores.push(() => {
      button.disabled = false
    })
  }

  return () => {
    for (const restore of restores) restore()
  }
}

const createValues = (form: HTMLFormElement, submitter: HTMLElement | null): FormData => {
  if (submitter) {
    try {
      return new FormData(form, submitter)
    } catch {
      // A submitter the form doesn't own, such as a removed temporary button, can't add its value.
    }
  }

  return new FormData(form)
}

export const readSubmitter = (event: Event): HTMLElement | null =>
  'submitter' in event && isFormHtmlElement(event.submitter) ? event.submitter : null

export interface LumenFormSubmitDetail {
  /** The submitted form. */
  readonly form: HTMLFormElement
  /** The control that submitted the form, when there is one. */
  readonly submitter: HTMLElement | null
  /** The submitted values, read before the pending state changes any control. */
  readonly values: FormData
  /**
   * Keeps the form pending until `result` settles. Resolve with field or form errors to show them;
   * resolve with nothing for success; reject to show the failure message. Call it before the
   * listener returns.
   */
  readonly waitUntil: (result: PromiseLike<LumenFormErrorInput>) => void
}

const submitDetails = new WeakMap<Event, LumenFormSubmitDetail>()

export const readSubmitDetail = (event: Event): LumenFormSubmitDetail | undefined => submitDetails.get(event)

export interface FormSubmission {
  /** Whether native submission should continue when no listener waits. */
  proceed: boolean
  results: PromiseLike<LumenFormErrorInput>[]
}

/** Asks the page to handle a valid submit through one cancelable, bubbling event. */
export const requestSubmission = (
  eventName: string,
  form: HTMLFormElement,
  submitter: HTMLElement | null
): FormSubmission => {
  const results: PromiseLike<LumenFormErrorInput>[] = []
  let dispatching = true

  const detail: LumenFormSubmitDetail = {
    form,
    submitter,
    values: createValues(form, submitter),
    waitUntil: result => {
      if (!dispatching) throw new Error(`Call waitUntil while ${eventName} dispatches.`)

      results.push(result)
    }
  }

  const request = new CustomEvent(eventName, { bubbles: true, cancelable: true, detail })

  submitDetails.set(request, detail)

  const proceed = form.dispatchEvent(request)

  dispatching = false

  return { proceed, results }
}

/** Waits for every result and merges their errors. A rejection becomes the failure message. */
export const settleSubmission = async (
  results: readonly PromiseLike<LumenFormErrorInput>[],
  readFailureMessage: () => string
): Promise<LumenFormErrors> => {
  // One failed request must not unlock the form while another listener is still saving.
  const settled = await Promise.allSettled(results.map(async result => normalizeLumenFormErrors(await result)))
  const errors = settled.flatMap(result => (result.status === 'fulfilled' ? [result.value] : []))
  const form = errors.flatMap(result => result.form)

  if (errors.length < settled.length) form.push(readFailureMessage())

  return { fields: errors.flatMap(result => result.fields), form }
}
