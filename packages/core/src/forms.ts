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
