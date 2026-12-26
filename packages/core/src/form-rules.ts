// Internal registry of the validators applications give their forms, kept apart so forms.ts can run
// them without importing the modules that resolve and render errors.

import type { NativeFormControl } from './form-dom.js'
import type { LumenFormErrors } from './forms.js'

export interface FormRuleRun {
  /** Controls whose message from the validator appeared, changed or went away. */
  changed: NativeFormControl[]
  /** Errors the previous run reported without a control to show them, and this one didn't. */
  settled: LumenFormErrors
}

export interface FormRules {
  /** Takes every message back from its control, as a reset does. */
  release: () => void
  run: () => FormRuleRun
  /** What the last run reported that no control can show. */
  readonly unplaced: LumenFormErrors
}

const rulesByForm = new WeakMap<HTMLFormElement, FormRules>()

export const readFormRules = (form: HTMLFormElement): FormRules | undefined => rulesByForm.get(form)

export const setFormRules = (form: HTMLFormElement, rules: FormRules | undefined): void => {
  if (rules) rulesByForm.set(form, rules)
  else rulesByForm.delete(form)
}

// The validator's message for each control it rejected. The control carries it as custom validity, so
// native validation, `:invalid` and every Lumen form path see it.
const ruleMessages = new WeakMap<Element, string>()

export const readRuleMessage = (control: Element): string | undefined => ruleMessages.get(control)

const nativeConstraints = [
  'badInput',
  'patternMismatch',
  'rangeOverflow',
  'rangeUnderflow',
  'stepMismatch',
  'tooLong',
  'tooShort',
  'typeMismatch',
  'valueMissing'
] as const satisfies readonly (keyof ValidityState)[]

/**
 * A control that breaks its own constraint reports that first. A schema calls an empty date invalid;
 * "This field is required" helps more, and custom validity would hide the browser's text for it.
 */
const breaksOwnConstraint = (control: NativeFormControl): boolean =>
  nativeConstraints.some(constraint => control.validity[constraint])

/** Whether a control's custom validity is free or came from the validator, not from the application. */
const canReplaceCustomValidity = (control: NativeFormControl): boolean => {
  if (!control.validity.customError) return true

  // A control that left validation, such as a disabled one, no longer reports its message.
  return ruleMessages.has(control) && (!control.willValidate || control.validationMessage === readRuleMessage(control))
}

interface ValidityHost extends Element {
  setCustomValidity: (message: string) => void
}

const isValidityHost = (element: Element | null): element is ValidityHost =>
  element !== null && 'setCustomValidity' in element && typeof element.setCustomValidity === 'function'

/** The custom element, such as `lumen-input`, that renders this control and reports its validity. */
const findValidityHost = (control: NativeFormControl): ValidityHost | null => {
  if (!('uiElementControl' in control.dataset)) return null

  let host = control.parentElement

  while (host && !host.localName.includes('-')) host = host.parentElement

  return isValidityHost(host) ? host : null
}

/** Sets a control's custom validity, and tells the element around it, which can't see that change. */
const setCustomValidity = (control: NativeFormControl, message: string): void => {
  control.setCustomValidity(message)

  findValidityHost(control)?.setCustomValidity(message)
}

export const holdRuleMessage = (control: NativeFormControl, message: string): void => {
  const replace = canReplaceCustomValidity(control)
  // The browser normalizes line breaks too; the comparison above needs the same text.
  const text = message.replaceAll('\r\n', '\n').replaceAll('\r', '\n')

  ruleMessages.set(control, text)

  if (replace) setCustomValidity(control, breaksOwnConstraint(control) ? '' : text)
}

export const releaseRuleMessage = (control: NativeFormControl): void => {
  if (!ruleMessages.has(control)) return

  if (canReplaceCustomValidity(control)) setCustomValidity(control, '')

  ruleMessages.delete(control)
}

/** Puts the validator's message back after a listener cleared the control's custom validity. */
export const restoreRuleMessage = (control: NativeFormControl): void => {
  const message = readRuleMessage(control)

  if (message === undefined || control.validity.customError || breaksOwnConstraint(control)) return

  setCustomValidity(control, message)
}
