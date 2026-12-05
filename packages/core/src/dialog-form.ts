import { setLumenButtonLoading } from './button-loading.js'
import {
  type LumenFieldError,
  type LumenFormErrorInput,
  type LumenFormErrors,
  normalizeLumenFormErrors
} from './forms.js'

/**
 * Dispatched, bubbling and cancelable, on a DialogForm's `<form>` after a submit passes validation.
 * Call `waitUntil` while the event dispatches to keep the dialog open until the request settles;
 * without it the form submits natively. Read the detail as {@link LumenDialogFormSubmitDetail}.
 */
export const lumenDialogFormSubmitEventName = 'ui:dialog-form-submit'

/**
 * Present on a dialog surface while dismissal is locked. Dialog, AlertDialog, Drawer and Sheet
 * ignore Escape, outside presses and their close controls until it is removed.
 */
export const lumenDialogDismissLockAttribute = 'data-dismiss-locked'

/** Default message a DialogForm shows when its submission throws or rejects. */
export const lumenDialogFormFailureMessage = 'Something went wrong. Try again.'

export interface LumenDialogFormSubmitDetail {
  /** The submitted form. */
  readonly form: HTMLFormElement
  /** The control that submitted the form, when there is one. */
  readonly submitter: HTMLElement | null
  /** The submitted values, read before the pending state changes any control. */
  readonly values: FormData
  /**
   * Keeps the dialog open and locked until `result` settles. Resolve with field or form errors to
   * keep it open and show them; resolve with nothing to close it; reject to show the failure
   * message. Call it before the listener returns.
   */
  readonly waitUntil: (result: PromiseLike<LumenFormErrorInput>) => void
}

const submitDetails = new WeakMap<Event, LumenDialogFormSubmitDetail>()

/**
 * Returns the detail of a {@link lumenDialogFormSubmitEventName} event a DialogForm dispatched, or
 * undefined for any other event.
 */
export const readLumenDialogFormSubmitDetail = (event: Event): LumenDialogFormSubmitDetail | undefined =>
  submitDetails.get(event)

const surfaceSelector = 'dialog, [data-ui-dialog], [data-ui-alert-dialog], [data-ui-drawer], [data-ui-sheet]'
const closeControlSelector =
  '[data-ui-dialog-close], [data-ui-alert-dialog-close], [data-ui-drawer-close], [data-ui-sheet-close]'
const summarySelector = '[data-ui-error-summary]'
const fieldRootSelector = '[data-ui-field], .ui-field, lumen-field'

const emptyErrors = (): LumenFormErrors => ({ fields: [], form: [] })

/** Whether a dialog surface currently refuses dismissal. */
export const isLumenDialogDismissLocked = (surface: Element | null | undefined): boolean =>
  surface?.hasAttribute(lumenDialogDismissLockAttribute) === true

/** Locks or releases a dialog surface's dismissal. Adapters set it while a DialogForm submits. */
export const setLumenDialogDismissLock = (surface: Element | null | undefined, locked: boolean): void => {
  surface?.toggleAttribute(lumenDialogDismissLockAttribute, locked)
}

type NativeControl = HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement

const isElement = (value: unknown): value is Element => {
  try {
    return typeof value === 'object' && value !== null && Element.prototype.matches.call(value, '*')
  } catch {
    return false
  }
}

const isHtmlElement = (value: unknown): value is HTMLElement =>
  isElement(value) && value.namespaceURI === 'http://www.w3.org/1999/xhtml' && 'focus' in value

const isNativeControl = (value: unknown): value is NativeControl =>
  isHtmlElement(value) && value.matches('input, select, textarea')

/** A native control, or a form-associated custom element that exposes the same validity surface. */
interface ConstraintControl extends HTMLElement {
  readonly validationMessage: string
  readonly validity: ValidityState
  readonly willValidate: boolean
}

const isConstraintControl = (value: unknown): value is ConstraintControl =>
  isHtmlElement(value) &&
  'validity' in value &&
  typeof value.validity === 'object' &&
  value.validity !== null &&
  'willValidate' in value &&
  typeof value.willValidate === 'boolean' &&
  'validationMessage' in value &&
  typeof value.validationMessage === 'string'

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

const controlName = (control: Element): string => control.getAttribute('name') || control.id

/**
 * The control an error names. An unnamed control inside a named form-associated element, such as
 * the native input a custom element wraps, reports through that element; other unnamed controls
 * report nothing.
 */
const resolveReportedControl = (control: ConstraintControl, form: HTMLFormElement): ConstraintControl | undefined => {
  if (controlName(control)) return control

  // Only a custom element wraps a control this way; a fieldset is a constraint group, not the control.
  for (let parent = control.parentElement; parent && parent !== form; parent = parent.parentElement) {
    if (parent.localName.includes('-') && isConstraintControl(parent)) return controlName(parent) ? parent : undefined
  }

  return undefined
}

/**
 * The `data-error-*` message for the invalid control's first failing constraint, read from the
 * reported control or its Field, else the browser's message.
 */
const getValidationMessage = (control: ConstraintControl, reported: ConstraintControl): string => {
  const field = reported.closest(fieldRootSelector)

  for (const [validityKey, attributeName] of validityMessageAttributes) {
    if (!control.validity[validityKey]) continue

    return reported.getAttribute(attributeName) ?? field?.getAttribute(attributeName) ?? control.validationMessage
  }

  return control.validationMessage
}

/**
 * Reads the invalid controls of a form, or of `controls` when given, as Lumen form errors in document
 * order. Native controls and form-associated custom elements count; an unnamed control reports
 * through the named form-associated element that wraps it, or not at all. Messages prefer the
 * `data-error-*` attributes Form uses, on the control or its Field, and a radio group or a wrapped
 * control reports once.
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

    fields.push({
      ...(reported.id ? { controlId: reported.id } : {}),
      message: getValidationMessage(control, reported),
      name
    })
  }

  return normalizeLumenFormErrors(fields)
}

const belongsToForm = (form: HTMLFormElement, element: HTMLElement): boolean =>
  isNativeControl(element) ? element.form === form : form.contains(element)

/**
 * Returns what should take focus after a failed submit: the first error's control inside the form
 * that can take focus, else the form's visible ErrorSummary, else null.
 */
export const resolveLumenFormErrorFocusTarget = (
  form: HTMLFormElement,
  errors: LumenFormErrors
): HTMLElement | null => {
  for (const error of errors.fields) {
    if (!error.controlId) continue

    const control = form.ownerDocument.getElementById(error.controlId)

    if (isHtmlElement(control) && belongsToForm(form, control) && !control.matches(':disabled')) return control
  }

  const summary = form.querySelector(`${summarySelector}:not([hidden])`)

  return isHtmlElement(summary) ? summary : null
}

const hasErrors = (errors: LumenFormErrors): boolean => errors.fields.length > 0 || errors.form.length > 0

const mergeErrors = (results: readonly LumenFormErrors[]): LumenFormErrors => ({
  fields: results.flatMap(result => result.fields),
  form: results.flatMap(result => result.form)
})

/** Writes errors into an ErrorSummary's list, linking each field error to its control. */
const renderErrorSummary = (summary: HTMLElement, errors: LumenFormErrors): void => {
  const document = summary.ownerDocument
  const items: { controlId?: string | undefined; message: string }[] = [
    ...errors.form.map(message => ({ message })),
    ...errors.fields
  ]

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

        link.textContent = item.message

        entry.append(link)
      } else {
        entry.textContent = item.message
      }

      return entry
    })
  )

  summary.hidden = items.length === 0
}

const fieldErrorSelector = '[data-ui-field-error], .ui-field__error'

const resolveErrorControls = (form: HTMLFormElement, error: LumenFieldError): HTMLElement[] => {
  if (error.controlId) {
    const control = form.ownerDocument.getElementById(error.controlId)

    return isHtmlElement(control) && belongsToForm(form, control) ? [control] : []
  }

  return [...form.elements].filter(
    (element): element is HTMLElement => isHtmlElement(element) && element.getAttribute('name') === error.name
  )
}

/**
 * Marks the controls of field errors the way the Astro and Elements Form workflows mark client
 * validation failures: `aria-invalid`, the Field's `data-invalid`, and the message in its FieldError.
 * The workflow clears these marks itself once the field validates again. Returns the marked controls.
 */
const markFieldErrors = (form: HTMLFormElement, errors: LumenFormErrors): HTMLElement[] => {
  const marked: HTMLElement[] = []

  for (const error of errors.fields) {
    for (const control of resolveErrorControls(form, error)) {
      if (marked.includes(control)) continue

      marked.push(control)

      control.setAttribute('aria-invalid', 'true')

      control.dataset.uiValidationInvalid = 'true'

      const field = control.closest<HTMLElement>(fieldRootSelector)

      if (!field) continue

      field.dataset.invalid = 'true'

      for (const element of field.querySelectorAll<HTMLElement>(fieldErrorSelector)) {
        element.dataset.uiValidationErrorBound = 'true'

        element.hidden = false

        element.textContent = error.message
      }
    }
  }

  return marked
}

/** Removes the marks {@link markFieldErrors} set and the Form workflow hasn't already cleared. */
const clearFieldErrors = (controls: readonly HTMLElement[]): void => {
  for (const control of controls) {
    if (control.dataset.uiValidationInvalid !== 'true') continue

    control.removeAttribute('aria-invalid')

    delete control.dataset.uiValidationInvalid

    const field = control.closest<HTMLElement>(fieldRootSelector)

    if (!field) continue

    field.dataset.invalid = 'false'

    for (const element of field.querySelectorAll<HTMLElement>(fieldErrorSelector)) {
      if (element.dataset.uiValidationErrorBound !== 'true') continue

      element.hidden = true

      element.textContent = ''
    }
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

const getSubmitter = (event: Event): HTMLElement | null =>
  'submitter' in event && isHtmlElement(event.submitter) ? event.submitter : null

const readControls = (detail: unknown): unknown[] | undefined => {
  if (typeof detail !== 'object' || detail === null || !('controls' in detail)) return undefined

  return Array.isArray(detail.controls) ? detail.controls : undefined
}

const isSubmitControl = (element: HTMLElement): boolean => {
  if (element.localName === 'lumen-button') return element.getAttribute('type') === 'submit'

  if (element.localName !== 'button' && element.localName !== 'input') return false

  return 'type' in element && (element.type === 'submit' || element.type === 'image')
}

/**
 * Shows the pending state on the form's actions: submit buttons load, close controls disable.
 * Returns a function that restores exactly what it changed.
 */
const markPendingActions = (form: HTMLFormElement): (() => void) => {
  const restores: (() => void)[] = []
  const candidates = new Set<HTMLElement>()

  for (const element of form.elements) if (isHtmlElement(element)) candidates.add(element)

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

export interface LumenDialogFormControllerOptions {
  /**
   * Returns the message shown in the ErrorSummary when a submission rejects. Defaults to the form's
   * `data-failure-message`, then {@link lumenDialogFormFailureMessage}.
   */
  failureMessage?: () => string | null | undefined
}

export interface LumenDialogFormController {
  /** Removes listeners and releases a pending lock; the form keeps submitting natively. */
  destroy: () => void
  /** Whether a submission is waiting on a `waitUntil` promise. */
  readonly pending: boolean
}

type SubmitStatus = 'error' | 'idle' | 'submitting'

const hasClose = (surface: HTMLElement): surface is HTMLElement & { close: () => void } =>
  typeof Reflect.get(surface, 'close') === 'function'

const closeSurface = (surface: HTMLElement | null): void => {
  if (!surface || !hasClose(surface)) return

  surface.close()
}

/**
 * Enhances a DialogForm's `<form>` inside a Dialog or AlertDialog for the Astro runtime and
 * Elements. It listens on the enclosing dialog, so the Form workflow's own submit validation runs
 * first. A valid submit dispatches {@link lumenDialogFormSubmitEventName}; a listener that calls
 * `waitUntil` starts the pending state:
 *
 * - The dialog refuses Escape, outside presses and close controls, the form is `aria-busy`, submit
 *   buttons load and close controls disable.
 * - Resolved errors and client validation failures fill the form's ErrorSummary, and focus moves to
 *   the first error's control or the summary. Resolved field errors also mark their controls
 *   `aria-invalid` and show in their Field's FieldError until the field validates again or the
 *   next attempt starts. A rejection shows the failure message and keeps every value.
 * - Success closes the dialog, whose own controller returns focus. Closing clears the errors.
 */
export const createLumenDialogFormController = (
  form: HTMLFormElement,
  options: LumenDialogFormControllerOptions = {}
): LumenDialogFormController => {
  const surface = form.parentElement?.closest<HTMLElement>(surfaceSelector) ?? null
  const root = surface ?? form.parentElement ?? form
  const abort = new AbortController()
  const { signal } = abort
  let pending = false
  let validating = false
  let destroyed = false
  let restoreActions: (() => void) | undefined

  const getFailureMessage = (): string =>
    options.failureMessage?.()?.trim() || form.dataset.failureMessage?.trim() || lumenDialogFormFailureMessage

  const setStatus = (status: SubmitStatus): void => {
    form.dataset.status = status

    if (status === 'submitting') form.setAttribute('aria-busy', 'true')
    else form.removeAttribute('aria-busy')
  }

  let markedControls: HTMLElement[] = []

  // `mark` is for errors no Form workflow has marked on their fields: returned errors, and client
  // errors in a form that skips native validation.
  const showErrors = (errors: LumenFormErrors, mark = false): void => {
    const summary = form.querySelector(summarySelector)

    if (isHtmlElement(summary)) renderErrorSummary(summary, errors)

    clearFieldErrors(markedControls)

    markedControls = mark ? markFieldErrors(form, errors) : []
  }

  const setPending = (next: boolean): void => {
    pending = next

    setLumenDialogDismissLock(surface, next)

    if (next) {
      setStatus('submitting')

      restoreActions = markPendingActions(form)

      return
    }

    restoreActions?.()

    restoreActions = undefined
  }

  const settle = async (results: readonly PromiseLike<LumenFormErrorInput>[]): Promise<void> => {
    let errors: LumenFormErrors

    try {
      errors = mergeErrors((await Promise.all(results)).map(normalizeLumenFormErrors))
    } catch {
      errors = { fields: [], form: [getFailureMessage()] }
    }

    if (destroyed) return

    setPending(false)

    if (!hasErrors(errors)) {
      setStatus('idle')

      showErrors(emptyErrors())

      closeSurface(surface)

      return
    }

    setStatus('error')

    showErrors(errors, true)

    resolveLumenFormErrorFocusTarget(form, errors)?.focus()
  }

  // Before the form's own listeners validate: a new attempt starts without the last returned errors.
  root.addEventListener(
    'submit',
    event => {
      if (event.target !== form || pending) return

      showErrors(emptyErrors())

      validating = true
    },
    { capture: true, signal }
  )

  form.addEventListener(
    'ui:invalid',
    event => {
      if (!validating) return

      const controls = readControls('detail' in event ? event.detail : undefined)

      if (controls) showErrors(readLumenFormValidationErrors(form, controls))
    },
    { signal }
  )

  // After the form's own listeners: the Form workflow has already canceled an invalid submit.
  root.addEventListener(
    'submit',
    event => {
      if (event.target !== form) return

      validating = false

      if (pending) {
        event.preventDefault()

        return
      }

      if (event.defaultPrevented) return

      const submitter = getSubmitter(event)

      // Without the Form workflow, a form that skips native validation still has to be valid.
      if (form.noValidate && !submitter?.hasAttribute('formnovalidate') && !form.checkValidity()) {
        event.preventDefault()

        const errors = readLumenFormValidationErrors(form)

        setStatus('error')

        showErrors(errors, true)

        resolveLumenFormErrorFocusTarget(form, errors)?.focus()

        return
      }

      const results: PromiseLike<LumenFormErrorInput>[] = []
      let dispatching = true

      const detail: LumenDialogFormSubmitDetail = {
        form,
        submitter,
        values: createValues(form, submitter),
        waitUntil: result => {
          if (!dispatching) {
            throw new Error(`Call waitUntil while ${lumenDialogFormSubmitEventName} dispatches.`)
          }

          results.push(result)
        }
      }

      const request = new CustomEvent(lumenDialogFormSubmitEventName, { bubbles: true, cancelable: true, detail })

      submitDetails.set(request, detail)

      const proceed = form.dispatchEvent(request)

      dispatching = false

      if (!results.length) {
        if (proceed) return

        // A listener took over the submission; the form is ready for the next attempt.
        event.preventDefault()

        setStatus('idle')

        return
      }

      event.preventDefault()

      setPending(true)

      // The Form workflow resets a canceled submit to idle in a microtask queued before this one.
      queueMicrotask(() => {
        if (pending) setStatus('submitting')
      })

      settle(results).catch(reportError)
    },
    { signal }
  )

  // Escape, Cancel and success all end here, so the next opening starts clean.
  root.addEventListener(
    'close',
    event => {
      if (event.target !== surface || pending) return

      setStatus('idle')

      showErrors(emptyErrors())
    },
    { signal }
  )

  form.addEventListener(
    'reset',
    () => {
      if (!pending) showErrors(emptyErrors())
    },
    { signal }
  )

  return {
    destroy: () => {
      destroyed = true

      abort.abort()

      if (pending) {
        setPending(false)

        setStatus('idle')
      }
    },
    get pending() {
      return pending
    }
  }
}
