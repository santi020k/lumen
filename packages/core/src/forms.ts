export const lumenFormStatuses = ['idle', 'validating', 'submitting', 'success', 'error'] as const

export type LumenFormStatus = (typeof lumenFormStatuses)[number]

export interface LumenFieldError {
  code?: string
  controlId?: string
  message: string
  name: string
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

export type LumenFormErrorInput =
  | LumenFormErrors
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

const isLumenFormErrors = (value: LumenFormErrorInput): value is LumenFormErrors =>
  Boolean(
    value &&
      !Array.isArray(value) &&
      'fields' in value &&
      isLumenFieldErrorArray(value.fields) &&
      'form' in value &&
      isStringArray(value.form) &&
      (value.fields.length > 0 || Object.keys(value).every(name => name === 'fields' || name === 'form'))
  )

const normalizeFieldError = (error: LumenFieldError): LumenFieldError | undefined => {
  const message = error.message.trim()
  const name = error.name.trim()

  if (!message || !name) return undefined

  return {
    ...(error.code ? { code: error.code } : {}),
    ...(error.controlId ? { controlId: error.controlId } : {}),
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

  if (isLumenFormErrors(input)) {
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

const fieldRootSelector = '[data-ui-field], .ui-field, lumen-field'
const fieldErrorSelector = '[data-ui-field-error], .ui-field__error, lumen-field-error'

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

type NativeFormControl = HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement

const formBlurCallbacks = new WeakMap<HTMLFormElement, (control: NativeFormControl) => void>()
const formBlurDocuments = new WeakSet<Document>()

interface FormSubmitPointer {
  controls: Set<NativeFormControl>
  form: HTMLFormElement
  pointerId: number | undefined
  settled: boolean
  submitter: HTMLButtonElement | HTMLInputElement
}

const isFormElement = (target: EventTarget | null): target is Element => {
  try {
    return target !== null && Element.prototype.matches.call(target, '*')
  } catch {
    return false
  }
}

const isNativeFormControl = (target: EventTarget | null): target is NativeFormControl =>
  isFormElement(target) &&
  target.namespaceURI === 'http://www.w3.org/1999/xhtml' &&
  target.matches('input, select, textarea')

const getFormPointerId = (event: Event): number | undefined =>
  'pointerId' in event && typeof event.pointerId === 'number' ? event.pointerId : undefined

/**
 * Runs blur validation without moving a native submit button during its pointer press. The first
 * adapter to bind a form owns the callback; Astro and Elements can share the same document. A
 * canceled or abandoned press still validates the current value after release. Native submission
 * and accepted reset discard pending blur work because they handle the form as a whole.
 */
export const bindLumenFormBlurValidation = (
  form: HTMLFormElement,
  validate: (control: NativeFormControl) => void
): void => {
  if (!formBlurCallbacks.has(form)) formBlurCallbacks.set(form, validate)

  const ownerDocument = form.ownerDocument

  if (formBlurDocuments.has(ownerDocument)) return

  formBlurDocuments.add(ownerDocument)

  let pointer: FormSubmitPointer | undefined

  const finish = (pending: FormSubmitPointer): void => {
    if (pointer !== pending) return

    pointer = undefined

    if (pending.settled) return

    const callback = formBlurCallbacks.get(pending.form)

    for (const control of pending.controls) {
      if (
        control.isConnected &&
        control.ownerDocument === ownerDocument &&
        control.form === pending.form &&
        !control.matches(':disabled') &&
        ownerDocument.activeElement !== control
      ) {
        callback?.(control)
      }
    }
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

    const callback = formBlurCallbacks.get(control.form)

    if (!callback) return

    if (pointer?.form === control.form && !pointer.settled) pointer.controls.add(control)
    else callback(control)
  })
}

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

/** The `data-error-*` message for the first failing constraint, else the browser's message. */
const getValidationMessage = (control: NativeFormControl): string => {
  const field = control.closest(fieldRootSelector)

  for (const [validityKey, attributeName] of validityMessageAttributes) {
    if (!control.validity[validityKey]) continue

    return control.getAttribute(attributeName) ?? field?.getAttribute(attributeName) ?? control.validationMessage
  }

  return control.validationMessage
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

  field.dataset.invalid = String(invalid)

  for (const error of field.querySelectorAll<HTMLElement>(fieldErrorSelector)) {
    error.dataset.uiValidationErrorBound = 'true'

    error.hidden = !invalid

    error.textContent = invalid ? message : ''
  }
}

/** Clears only what validation generated, so an error the page rendered survives a reset. */
const resetControlValidity = (control: NativeFormControl): void => {
  if (control.dataset.uiValidationInvalid !== 'true') return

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
 * result. A valid control that validation never marked keeps an error the page or server rendered.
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

  const invalid = !control.validity.valid

  if (invalid || control.dataset.uiValidationInvalid === 'true') {
    setLumenFieldValidity(control, invalid, invalid ? getValidationMessage(control) : '')
  }

  return !invalid
}
