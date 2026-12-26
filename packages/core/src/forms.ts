import {
  fieldErrorSelector,
  fieldRootSelector,
  hasReturnedError,
  isFormElement,
  isFormHtmlElement,
  isNativeFormControl,
  isPromiseLike,
  type NativeFormControl,
  readControlGroup,
  readReturnedError,
  releaseReturnedError
} from './form-dom.js'
import { readControlMessage, readValidityMessage } from './form-messages.js'
import { readFormRules, restoreRuleMessage } from './form-rules.js'

export const lumenFormStatuses = ['idle', 'validating', 'submitting', 'success', 'error'] as const

export type LumenFormStatus = (typeof lumenFormStatuses)[number]

export interface LumenFieldError {
  code?: string
  controlId?: string
  /**
   * Names the field in an ErrorSummary when the message doesn't, as with the browser's own "Please
   * fill out this field". A FieldError shows the message alone.
   */
  label?: string
  message: string
  name: string
}

/** The attributes a labelled Field gives its control. Spread them on the control. */
export interface LumenFieldControl {
  'aria-describedby': string
  'aria-invalid'?: 'true'
  id: string
  name?: string
  required?: true
}

export interface LumenFormErrors {
  fields: LumenFieldError[]
  form: string[]
}

export interface LumenFormSuccess<Data = unknown> {
  data: Data
  errors?: never
  success: true
}

export interface LumenFormFailure {
  data?: never
  errors: LumenFormErrors
  success: false
}

export type LumenFormResult<Data = unknown> = LumenFormFailure | LumenFormSuccess<Data>

interface StructuredFormErrors {
  fields: readonly LumenFieldError[]
  form?: readonly string[] | string | null | undefined
}

/** Errors by field name, a list of them, or `LumenFormErrors`, whose `form` can be left out. */
export type LumenFormErrorInput =
  | StructuredFormErrors
  | Record<string, readonly string[] | string | null | undefined>
  | readonly LumenFieldError[]
  | null
  | undefined

const isStringArray = (value: unknown): value is readonly string[] =>
  Array.isArray(value) && value.every((message: unknown) => typeof message === 'string')

const isOptionalString = (value: unknown): boolean => value === undefined || typeof value === 'string'

const isLumenFieldError = (value: unknown): value is LumenFieldError => {
  if (typeof value !== 'object' || value === null) return false

  if (!('message' in value) || typeof value.message !== 'string') return false

  if (!('name' in value) || typeof value.name !== 'string') return false

  if ('code' in value && !isOptionalString(value.code)) return false

  if ('label' in value && !isOptionalString(value.label)) return false

  return !('controlId' in value) || isOptionalString(value.controlId)
}

const isLumenFieldErrorArray = (value: unknown): value is readonly LumenFieldError[] =>
  Array.isArray(value) && value.every(isLumenFieldError)

const compactMessages = (value: readonly string[] | string | null | undefined): string[] => {
  if (typeof value === 'string') {
    const message = value.trim()

    return message ? [message] : []
  }

  if (!isStringArray(value)) return []

  return value.map(message => message.trim()).filter(Boolean)
}

// A field can be called `fields` too, but its messages are text, never objects.
const isStructuredFormErrors = (value: LumenFormErrorInput): value is StructuredFormErrors =>
  Boolean(
    value &&
      !Array.isArray(value) &&
      'fields' in value &&
      isLumenFieldErrorArray(value.fields) &&
      (value.fields.length > 0 || Object.keys(value).every(name => name === 'fields' || name === 'form'))
  )

const normalizeFieldError = (error: LumenFieldError): LumenFieldError | undefined => {
  const message = error.message.trim()
  const name = error.name.trim()

  if (!message || !name) return undefined

  return {
    ...(error.code ? { code: error.code } : {}),
    ...(error.controlId ? { controlId: error.controlId } : {}),
    ...(error.label ? { label: error.label } : {}),
    message,
    name
  }
}

export const normalizeLumenFormErrors = (input: LumenFormErrorInput): LumenFormErrors => {
  if (!input) return { fields: [], form: [] }

  if (isLumenFieldErrorArray(input)) {
    return {
      fields: input.map(normalizeFieldError).filter((error): error is LumenFieldError => Boolean(error)),
      form: []
    }
  }

  if (isStructuredFormErrors(input)) {
    return {
      fields: input.fields.map(normalizeFieldError).filter((error): error is LumenFieldError => Boolean(error)),
      form: compactMessages(input.form)
    }
  }

  const fields: LumenFieldError[] = []
  const form: string[] = []

  for (const [name, value] of Object.entries(input)) {
    const messages = compactMessages(value)

    if (name === 'form' || name === 'root') {
      form.push(...messages)

      continue
    }

    for (const message of messages) {
      const error = normalizeFieldError({ message, name })

      if (error) fields.push(error)
    }
  }

  return { fields, form }
}

export const getLumenFieldErrors = (errors: LumenFormErrors, name: string): LumenFieldError[] =>
  errors.fields.filter(error => error.name === name)

/** What an ErrorSummary says about one error: its message, after the field's label when it has one. */
export const getLumenErrorSummaryMessage = ({ label, message }: { label?: string; message: string }): string =>
  label ? `${label}: ${message}` : message

export const createLumenFormSuccess = <Data>(data: Data): LumenFormSuccess<Data> => ({ data, success: true })

export const createLumenFormFailure = (errors: LumenFormErrorInput): LumenFormFailure => ({
  errors: normalizeLumenFormErrors(errors),
  success: false
})

/** One path segment of a Standard Schema issue: a key, or an object carrying the key. */
export type LumenSchemaIssuePathSegment = PropertyKey | { readonly key: PropertyKey }

/**
 * The issue shape shared by Standard Schema validators (Zod, Valibot, ArkType and others). Lumen
 * depends on the shape only, never on a schema library.
 */
export interface LumenSchemaIssue {
  readonly message: string
  readonly path?: readonly LumenSchemaIssuePathSegment[] | undefined
}

const maxSchemaIssues = 500
const maxSchemaPathSegments = 32

const toPathKey = (segment: LumenSchemaIssuePathSegment): string | undefined => {
  const key = typeof segment === 'object' ? segment.key : segment

  if (typeof key === 'string') return key

  return typeof key === 'number' && Number.isInteger(key) ? String(key) : undefined
}

/**
 * Joins an issue path into a field name, or returns undefined for a form-level issue. A path past the
 * segment cap can't name a real control, and truncating it would pin the message to an ancestor field.
 */
const toFieldName = (path: readonly LumenSchemaIssuePathSegment[] | undefined): string | undefined => {
  if (!path?.length || path.length > maxSchemaPathSegments) return undefined

  const keys = path.map(toPathKey)

  return keys.includes(undefined) ? undefined : keys.join('.')
}

/**
 * Maps schema issues to Lumen form errors. A path becomes a dot-joined field name such as
 * `contacts.0.email`; an issue without a path, with a symbol key, or with a path longer than 32
 * segments becomes a form-level message.
 * Pass `getControlId` to link a field name to its visible control.
 */
export const normalizeLumenSchemaIssues = (
  issues: readonly LumenSchemaIssue[] | null | undefined,
  getControlId?: (name: string) => string | undefined
): LumenFormErrors => {
  const fields: LumenFieldError[] = []
  const form: string[] = []

  for (const issue of issues?.slice(0, maxSchemaIssues) ?? []) {
    const message = issue.message.trim()

    if (!message) continue

    const name = toFieldName(issue.path)

    if (name === undefined) {
      form.push(message)

      continue
    }

    const controlId = getControlId?.(name)

    fields.push({ ...(controlId ? { controlId } : {}), message, name })
  }

  return { fields, form }
}

/** The part of a Standard Schema that Lumen calls. Zod, Valibot and ArkType schemas have it. */
export interface LumenStandardSchema {
  readonly '~standard': {
    readonly validate: (value: unknown) => LumenSchemaResult | PromiseLike<LumenSchemaResult>
  }
}

export interface LumenSchemaResult {
  readonly issues?: readonly LumenSchemaIssue[] | undefined
}

/**
 * Turns a Standard Schema into a form validator, for `Form validate`, `setLumenFormValidator` or a
 * server that received the same `FormData`. The schema reads one entry per field name, the last one
 * when a name repeats; pass `toInput` for lists, numbers, checkboxes or nested values. It throws for
 * a schema that answers with a promise.
 */
export const createLumenSchemaValidator =
  (schema: LumenStandardSchema, toInput: (values: FormData) => unknown = values => Object.fromEntries(values)) =>
  (values: FormData): LumenFormErrors => {
    const result = schema['~standard'].validate(toInput(values))

    if (isPromiseLike(result)) {
      throw new TypeError('This schema answers with a promise. Run its asynchronous rules in the submission instead.')
    }

    return normalizeLumenSchemaIssues(result.issues)
  }

/**
 * Whether the control's field already shows a Lumen error message. Form workflows focus such a
 * control without `reportValidity()`, so the browser's own bubble doesn't repeat the message beside
 * it. A control without a visible message still gets the browser's report.
 */
export const isLumenFieldErrorShown = (control: Element): boolean => {
  const field = control.closest(fieldRootSelector)

  if (!field) return false

  for (const error of field.querySelectorAll<HTMLElement>(fieldErrorSelector)) {
    if (!error.hidden && !error.closest('[hidden]') && error.textContent?.trim()) return true
  }

  return false
}

/** Why a control validates: it lost focus, or it changed while its error was showing. */
export type LumenFormValidationReason = 'blur' | 'edit'

export interface LumenFormBlurValidationOptions {
  /**
   * Whether a control's error is showing, so an edit should check it again. Defaults to the marks
   * {@link setLumenFieldValidity} leaves on the control.
   */
  hasError?: (control: NativeFormControl) => boolean
  /**
   * Receives the errors a form's validator no longer reports and no control could show, such as a
   * form message, so the page can take them down. See `setLumenFormValidator`.
   */
  onSettled?: (errors: LumenFormErrors) => void
}

interface FormBlurBinding {
  hasError: (control: NativeFormControl) => boolean
  onSettled: ((errors: LumenFormErrors) => void) | undefined
  validate: (control: NativeFormControl, reason: LumenFormValidationReason) => void
}

const isErrorMarked = (control: NativeFormControl): boolean =>
  control.dataset.uiValidationInvalid === 'true' || hasReturnedError(control)

/**
 * The native controls an edit event is about. A custom element such as `lumen-input` stops its
 * control's events and dispatches its own, so the target is the element around the control.
 */
const readEditedControls = (target: EventTarget | null): NativeFormControl[] => {
  if (isNativeFormControl(target)) return readControlGroup(target)

  return isFormHtmlElement(target) && target.localName.includes('-')
    ? [...target.querySelectorAll('input, select, textarea')].filter(isNativeFormControl)
    : []
}

/**
 * Runs the form's validator once, then checks `controls` and every control whose shown error the run
 * changed, such as an end date that a new start date made valid.
 */
const checkControls = (
  form: HTMLFormElement,
  binding: FormBlurBinding,
  controls: readonly NativeFormControl[],
  reason: LumenFormValidationReason
): void => {
  const run = readFormRules(form)?.run()

  for (const control of controls) binding.validate(control, reason)

  if (!run) return

  for (const control of run.changed) {
    if (!controls.includes(control) && binding.hasError(control)) binding.validate(control, 'edit')
  }

  if (run.settled.fields.length || run.settled.form.length) binding.onSettled?.(run.settled)
}

const formBlurCallbacks = new WeakMap<HTMLFormElement, FormBlurBinding>()
const formBlurDocuments = new WeakSet<Document>()

interface FormSubmitPointer {
  controls: Set<NativeFormControl>
  form: HTMLFormElement
  pointerId: number | undefined
  settled: boolean
  submitter: HTMLButtonElement | HTMLInputElement
}

const getFormPointerId = (event: Event): number | undefined =>
  'pointerId' in event && typeof event.pointerId === 'number' ? event.pointerId : undefined

/**
 * Validates a control when it loses focus and, once its error shows, on every edit, so the message
 * goes away as soon as the value is fixed. A field that hasn't failed yet stays quiet while someone
 * types.
 *
 * Blur validation never moves a native submit button during its pointer press. The first adapter to
 * bind a form owns the callback; Astro and Elements can share the same document. A canceled or
 * abandoned press still validates the current value after release. Native submission and accepted
 * reset discard pending blur work because they handle the form as a whole.
 */
export const bindLumenFormBlurValidation = (
  form: HTMLFormElement,
  validate: (control: NativeFormControl, reason: LumenFormValidationReason) => void,
  { hasError = isErrorMarked, onSettled }: LumenFormBlurValidationOptions = {}
): void => {
  if (!formBlurCallbacks.has(form)) formBlurCallbacks.set(form, { hasError, onSettled, validate })

  const ownerDocument = form.ownerDocument

  if (formBlurDocuments.has(ownerDocument)) return

  formBlurDocuments.add(ownerDocument)

  let pointer: FormSubmitPointer | undefined

  const finish = (pending: FormSubmitPointer): void => {
    if (pointer !== pending) return

    pointer = undefined

    if (pending.settled) return

    const binding = formBlurCallbacks.get(pending.form)

    const controls = [...pending.controls].filter(
      control =>
        control.isConnected &&
        control.ownerDocument === ownerDocument &&
        control.form === pending.form &&
        !control.matches(':disabled') &&
        ownerDocument.activeElement !== control
    )

    if (binding && controls.length) checkControls(pending.form, binding, controls, 'blur')
  }

  const begin = (event: MouseEvent): void => {
    if (event.button !== 0 || ('isPrimary' in event && event.isPrimary === false)) return

    const target = event.target
    const submitter = isFormElement(target)
      ? target.closest<HTMLButtonElement | HTMLInputElement>('button, input')
      : null
    const owner = submitter?.form
    const canSubmit =
      submitter &&
      (submitter.type === 'submit' || submitter.type === 'image') &&
      !submitter.matches(':disabled') &&
      owner &&
      formBlurCallbacks.has(owner)

    // Compatibility mousedown follows pointerdown; retain already queued blur callbacks.
    if (canSubmit && pointer?.submitter === submitter) return

    if (pointer) finish(pointer)

    if (canSubmit && owner) {
      pointer = { controls: new Set(), form: owner, pointerId: getFormPointerId(event), settled: false, submitter }
    }
  }

  const end = (event: Event): void => {
    const pending = pointer

    if (!pending) return

    // Only the press that deferred blur can release it. Compatibility mouse events have no
    // pointer id; use them only when mousedown started the press without Pointer Events.
    if (event.type !== 'blur') {
      if (pending.pointerId !== undefined && getFormPointerId(event) !== pending.pointerId) return
      if (pending.pointerId === undefined && 'isPrimary' in event && event.isPrimary === false) return
    }

    // Native click and submit follow pointerup before the next task.
    globalThis.setTimeout(() => {
      finish(pending)
    })
  }

  ownerDocument.addEventListener('pointerdown', begin, true)
  ownerDocument.addEventListener('mousedown', begin, true)
  ownerDocument.addEventListener('pointerup', end, true)
  ownerDocument.addEventListener('mouseup', end, true)
  ownerDocument.addEventListener('pointercancel', end, true)
  ownerDocument.addEventListener('click', end, true)
  ownerDocument.defaultView?.addEventListener('blur', end)

  ownerDocument.addEventListener(
    'submit',
    event => {
      if (pointer?.form === event.target) pointer.settled = true
    },
    true
  )

  ownerDocument.addEventListener(
    'reset',
    event => {
      const pending = pointer

      if (pending?.form !== event.target) return

      queueMicrotask(() => {
        if (!event.defaultPrevented) pending.settled = true
      })
    },
    true
  )

  ownerDocument.addEventListener('focusout', event => {
    const control = event.target

    // Disabling a focused control, directly or through its fieldset, moves focus away; it leaves
    // validation, so keep its last error.
    if (!isNativeFormControl(control) || !control.form || control.matches(':disabled')) return

    const binding = formBlurCallbacks.get(control.form)

    if (!binding) return

    if (pointer?.form === control.form && !pointer.settled) pointer.controls.add(control)
    else checkControls(control.form, binding, [control], 'blur')
  })

  const edited = new Set<NativeFormControl>()

  const checkEdited = (): void => {
    const controls = [...edited].filter(control => control.isConnected && !control.matches(':disabled'))

    edited.clear()

    for (const form of new Set(controls.map(control => control.form))) {
      const binding = form ? formBlurCallbacks.get(form) : undefined

      if (!form || !binding) continue

      const reported = controls.filter(control => control.form === form && binding.hasError(control))

      checkControls(form, binding, reported, 'edit')
    }
  }

  const queueEdited = (event: Event): void => {
    for (const control of readEditedControls(event.target)) {
      const { form } = control
      const binding = form ? formBlurCallbacks.get(form) : undefined

      if (!form || !binding) continue

      // With a validator, an edit in one field can fix the error another one shows.
      if (!binding.hasError(control) && !readFormRules(form)) continue

      // Text inputs report `change` as a submit press takes their focus; keep the button in place.
      if (pointer?.form === form && !pointer.settled) pointer.controls.add(control)
      else edited.add(control)
    }

    // A later task sees the validity a control or its framework sets while it handles the same event.
    if (edited.size) globalThis.setTimeout(checkEdited)
  }

  ownerDocument.addEventListener('input', queueEdited)
  ownerDocument.addEventListener('change', queueEdited)
}

/** The message of the first control in a Field that is still marked as invalid. */
const readFieldMessage = (field: HTMLElement): string => {
  for (const control of field.querySelectorAll('[data-ui-validation-invalid="true"]')) {
    const message = isNativeFormControl(control) ? readControlMessage(control) : ''

    if (message) return message
  }

  return ''
}

/**
 * Marks a control and its Field as invalid with a message, or clears them. Clearing hides whatever
 * the FieldError shows, including a message the server rendered; validation goes through
 * {@link validateLumenFormControl}, which leaves such a message alone.
 */
export const setLumenFieldValidity = (control: NativeFormControl, invalid: boolean, message = ''): void => {
  if (invalid) {
    control.setAttribute('aria-invalid', 'true')

    control.dataset.uiValidationInvalid = 'true'
  } else if (control.dataset.uiValidationInvalid === 'true') {
    control.removeAttribute('aria-invalid')

    delete control.dataset.uiValidationInvalid
  }

  const field = control.closest<HTMLElement>(fieldRootSelector)

  if (!field) return

  // A Field can hold several controls, such as a code and a number. Fixing one leaves the other's error.
  const shown = invalid ? message : readFieldMessage(field)

  field.dataset.invalid = String(invalid || shown !== '')

  for (const error of field.querySelectorAll<HTMLElement>(fieldErrorSelector)) {
    error.dataset.uiValidationErrorBound = 'true'

    error.hidden = !shown

    error.textContent = shown
  }
}

/** Clears only what validation generated, so an error the page rendered survives a reset. */
const resetControlValidity = (control: NativeFormControl): void => {
  if (control.dataset.uiValidationInvalid !== 'true') return

  releaseReturnedError(control)

  control.removeAttribute('aria-invalid')

  delete control.dataset.uiValidationInvalid

  const field = control.closest<HTMLElement>(fieldRootSelector)

  if (!field) return

  field.dataset.invalid = 'false'

  for (const error of field.querySelectorAll<HTMLElement>(fieldErrorSelector)) {
    if (error.dataset.uiValidationErrorBound !== 'true') continue

    error.hidden = true

    error.textContent = ''
  }
}

const pendingFormResets = new WeakMap<HTMLFormElement, () => void>()

/** Finishes a reset that was accepted but whose deferred cleanup hasn't run yet. */
export const flushLumenFormReset = (form: HTMLFormElement): void => {
  pendingFormResets.get(form)?.()
}

/**
 * Handles a form's `reset` event. Once dispatch ends, an accepted reset clears generated validation
 * and calls `onAccepted`; a canceled one changes nothing. A validation or submit that starts before
 * the deferred cleanup must finish it first through {@link flushLumenFormReset}.
 */
export const handleLumenFormReset = (form: HTMLFormElement, event: Event, onAccepted?: () => void): void => {
  flushLumenFormReset(form)

  let settled = false

  const completeReset = (): void => {
    // A later listener can still cancel the event while it is being dispatched.
    if (settled || event.eventPhase !== 0) return

    settled = true

    if (pendingFormResets.get(form) === completeReset) pendingFormResets.delete(form)

    if (event.defaultPrevented) return

    readFormRules(form)?.release()

    onAccepted?.()

    for (const element of form.elements) {
      if (isNativeFormControl(element) && element.type !== 'hidden') resetControlValidity(element)
    }
  }

  pendingFormResets.set(form, completeReset)

  globalThis.setTimeout(completeReset)
}

/**
 * Validates one control: dispatches `ui:validate`, runs `onValidate`, then shows or clears the
 * result. A valid control that validation never marked keeps an error the page or server rendered,
 * and an error a submission returned stays until the control's value changes.
 */
export const validateLumenFormControl = (
  control: NativeFormControl,
  form: HTMLFormElement,
  onValidate?: (detail: { control: NativeFormControl; form: HTMLFormElement; value: string }) => void
): boolean => {
  flushLumenFormReset(form)

  const detail = { control, form, value: control.value }

  form.dispatchEvent(new CustomEvent('ui:validate', { bubbles: true, detail }))

  onValidate?.(detail)

  // A listener that clears its own custom validity would take the form validator's message with it.
  restoreRuleMessage(control)

  if (!control.validity.valid) {
    releaseReturnedError(control)

    setLumenFieldValidity(control, true, readValidityMessage(control))

    return false
  }

  if (hasReturnedError(control)) {
    if (readReturnedError(control) !== undefined) return true

    releaseReturnedError(control)

    // The page may have rendered this error itself; its mark goes with the value it described.
    control.dataset.uiValidationInvalid = 'true'
  }

  if (control.dataset.uiValidationInvalid === 'true') setLumenFieldValidity(control, false)

  return true
}
