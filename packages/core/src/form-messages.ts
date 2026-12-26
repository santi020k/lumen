// Which message a control shows for its first failed constraint: the `data-error-*` attribute of the
// control, its Field or the form, else the browser's text. The form's validator speaks last.

import { fieldRootSelector, isNativeFormControl, type NativeFormControl, readReturnedError } from './form-dom.js'
import { readRuleMessage } from './form-rules.js'
import { type LumenValidationMessages, resolveLumenLocale } from './locale.js'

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

type ValidityMessageAttribute = (typeof validityMessageAttributes)[number][1]

const formMessageAttributes = {
  badInput: 'data-error-bad-input',
  earliest: 'data-error-earliest',
  email: 'data-error-email',
  latest: 'data-error-latest',
  max: 'data-error-max',
  min: 'data-error-min',
  pattern: 'data-error-pattern',
  required: 'data-error-required',
  step: 'data-error-step',
  tooLong: 'data-error-too-long',
  tooShort: 'data-error-too-short',
  url: 'data-error-url'
} as const satisfies Record<keyof LumenValidationMessages, `data-error-${string}`>

export type LumenValidationMessageAttributes = Partial<
  Record<(typeof formMessageAttributes)[keyof LumenValidationMessages], string>
>

const isMessageKey = (key: string): key is keyof LumenValidationMessages => Object.hasOwn(formMessageAttributes, key)

/**
 * The `data-error-*` attributes that give every control of a form its messages. Spread them on the
 * `<form>`; an attribute on a control or its Field still wins. Empty messages are left out.
 */
export const getLumenValidationMessageAttributes = (
  messages: Partial<LumenValidationMessages> | undefined
): LumenValidationMessageAttributes => {
  const attributes: LumenValidationMessageAttributes = {}

  for (const key of Object.keys(formMessageAttributes).filter(isMessageKey)) {
    const message = messages?.[key]

    if (message?.trim()) attributes[formMessageAttributes[key]] = message
  }

  return attributes
}

interface ConstraintSource extends Element {
  readonly validationMessage: string
  readonly validity: ValidityState
}

const dateTypes = new Set(['date', 'datetime-local', 'month', 'time', 'week'])

const dateFormats: Partial<Record<string, Intl.DateTimeFormatOptions>> = {
  date: { dateStyle: 'medium' },
  'datetime-local': { dateStyle: 'medium', timeStyle: 'short' },
  month: { month: 'long', year: 'numeric' }
}

const readType = (control: Element, reported: Element): string =>
  (control.getAttribute('type') ?? reported.getAttribute('type') ?? '').toLowerCase()

/** The form's attributes for a constraint, most specific first. One text can't suit an email and a URL. */
const readFormAttributes = (attribute: ValidityMessageAttribute, type: string): readonly string[] => {
  if (attribute === 'data-error-type' && type === 'email') return ['data-error-email', attribute]
  if (attribute === 'data-error-type' && type === 'url') return ['data-error-url', attribute]
  if (attribute === 'data-error-min' && dateTypes.has(type)) return ['data-error-earliest', attribute]
  if (attribute === 'data-error-max' && dateTypes.has(type)) return ['data-error-latest', attribute]

  return [attribute]
}

/** A limit the way the page's language writes it: 1,000 or 1.000, and a date instead of 2026-01-31. */
const formatLimit = (value: string, type: string, locale: string): string => {
  const dateFormat = dateFormats[type]

  if (dateFormat) {
    // Without a zone the browser reads a date and time as local; both sides stay in UTC here.
    const date = new Date(type === 'datetime-local' ? `${value}Z` : value)

    return Number.isNaN(date.getTime())
      ? value
      : new Intl.DateTimeFormat(locale, { ...dateFormat, timeZone: 'UTC' }).format(date)
  }

  if (type !== 'number' && type !== 'range') return value

  const number = Number(value)

  return value.trim() && Number.isFinite(number)
    ? new Intl.NumberFormat(locale, { maximumFractionDigits: 20 }).format(number)
    : value
}

const limitPattern = /\{(min|max|minlength|maxlength|step)\}/g

/** Fills `{min}`, `{max}`, `{minlength}`, `{maxlength}` and `{step}` from the control's attributes. */
const fillLimits = (message: string, control: Element, reported: Element): string => {
  if (!message.includes('{')) return message

  const type = readType(control, reported)
  const lang = reported.closest('[lang]')?.getAttribute('lang') ?? undefined
  const locale = resolveLumenLocale(lang)

  return message.replace(limitPattern, (placeholder, name: string) => {
    const value = control.getAttribute(name) ?? reported.getAttribute(name) ?? (name === 'step' ? '1' : null)

    if (value === null) return placeholder

    // A step is an amount, never a date.
    return formatLimit(value, name === 'step' ? 'number' : type, locale)
  })
}

const readFormMessage = (
  control: ConstraintSource,
  reported: Element,
  attribute: ValidityMessageAttribute
): string | undefined => {
  const form = isNativeFormControl(control) ? control.form : reported.closest('form')

  if (!form) return undefined

  for (const name of readFormAttributes(attribute, readType(control, reported))) {
    const message = form.getAttribute(name)

    if (message) return message
  }

  return undefined
}

export interface ControlReport {
  /** Whether the message could be about any field, so an ErrorSummary has to name this one. */
  generic: boolean
  message: string
}

/** The message for a control's first failing constraint, reported through `reported`. */
export const readValidityReport = (control: ConstraintSource, reported: Element = control): ControlReport => {
  const rule = readRuleMessage(control)
  const failed = validityMessageAttributes.find(([validityKey]) => control.validity[validityKey])

  if (failed) {
    const [validityKey, attribute] = failed

    // The validator's text says what is wrong now; `data-error-custom` is for other custom errors.
    if (validityKey === 'customError' && rule !== undefined) return { generic: false, message: rule }

    const own = reported.getAttribute(attribute) ?? reported.closest(fieldRootSelector)?.getAttribute(attribute)

    if (typeof own === 'string') return { generic: false, message: fillLimits(own, control, reported) }

    const shared = readFormMessage(control, reported, attribute)

    if (shared !== undefined) return { generic: true, message: fillLimits(shared, control, reported) }
  }

  return { generic: true, message: control.validationMessage }
}

export const readValidityMessage = (control: ConstraintSource, reported: Element = control): string =>
  readValidityReport(control, reported).message

/** What a control's Field should say about it now, or an empty message when nothing is wrong. */
export const readControlReport = (control: NativeFormControl): ControlReport =>
  control.validity.valid ? { generic: false, message: readReturnedError(control) ?? '' } : readValidityReport(control)

export const readControlMessage = (control: NativeFormControl): string => readControlReport(control).message
