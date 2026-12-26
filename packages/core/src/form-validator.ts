import { isNativeFormControl, isPromiseLike, type NativeFormControl } from './form-dom.js'
import { emptyFormErrors, linkLumenFormErrors, lumenFormFailureMessage, resolveErrorControls } from './form-errors.js'
import {
  type FormRules,
  holdRuleMessage,
  readFormRules,
  readRuleMessage,
  releaseRuleMessage,
  setFormRules
} from './form-rules.js'
import { type LumenFormErrorInput, type LumenFormErrors, normalizeLumenFormErrors } from './forms.js'

/**
 * Checks the submitted values as a whole, such as an end date against its start date. Return field
 * or form errors, or nothing when the values are fine. It answers synchronously, because it runs on
 * every edit; return errors that need a request from the submission instead.
 */
export type LumenFormValidator = (values: FormData) => LumenFormErrorInput

export interface LumenFormValidatorOptions {
  /** The form message shown when the validator throws. Defaults to the form's `data-failure-message`. */
  failureMessage?: () => string | undefined
}

const canCarryMessage = (element: HTMLElement): element is NativeFormControl =>
  isNativeFormControl(element) && element.willValidate

/** A validator that breaks must not let the form through, so its failure is an error of its own. */
const readErrors = (
  form: HTMLFormElement,
  validator: LumenFormValidator,
  failureMessage: LumenFormValidatorOptions['failureMessage']
): LumenFormErrors => {
  try {
    const result = validator(new FormData(form))

    if (isPromiseLike(result)) {
      throw new TypeError(
        'A form validator answers synchronously. Return errors that need a request from the submission.'
      )
    }

    return normalizeLumenFormErrors(result)
  } catch (error) {
    reportError(error)

    return {
      fields: [],
      form: [failureMessage?.()?.trim() || form.dataset.failureMessage?.trim() || lumenFormFailureMessage]
    }
  }
}

const createRules = (
  form: HTMLFormElement,
  validator: LumenFormValidator,
  { failureMessage }: LumenFormValidatorOptions
): FormRules => {
  let held: ReadonlySet<NativeFormControl> = new Set()
  let unplaced = emptyFormErrors()

  return {
    release: () => {
      for (const control of held) releaseRuleMessage(control)

      held = new Set()
      unplaced = emptyFormErrors()
    },
    run: () => {
      const errors = readErrors(form, validator, failureMessage)
      const previous = unplaced
      const placed = new Map<NativeFormControl, string>()
      const current: LumenFormErrors = { fields: [], form: errors.form }

      for (const error of errors.fields) {
        const control = resolveErrorControls(form, error).find(canCarryMessage)

        // A control shows one message at a time; the next one appears once this one is fixed.
        if (!control) current.fields.push(error)
        else if (!placed.has(control)) placed.set(control, error.message)
      }

      const changed = new Set<NativeFormControl>()

      for (const control of held) {
        if (placed.has(control)) continue

        releaseRuleMessage(control)

        changed.add(control)
      }

      for (const [control, message] of placed) {
        const before = readRuleMessage(control)

        holdRuleMessage(control, message)

        if (readRuleMessage(control) !== before) changed.add(control)
      }

      held = new Set(placed.keys())
      unplaced = current

      return {
        changed: [...changed],
        settled: {
          fields: previous.fields.filter(
            error => !current.fields.some(item => item.name === error.name && item.message === error.message)
          ),
          form: previous.form.filter(message => !current.form.includes(message))
        }
      }
    },
    get unplaced() {
      return unplaced
    }
  }
}

/**
 * Gives an enhanced Form rules that involve more than one field. The validator runs when a control
 * loses focus, on every edit and before each submit. Its field errors behave like native constraints:
 * they show on their fields once a field is left or a submit fails, and one leaves as soon as any
 * edit fixes it. Form errors show in the ErrorSummary. A control that breaks its own constraint, such
 * as `required`, reports that first.
 *
 * It also runs while required fields are empty, so skip values that aren't there yet. A
 * `formnovalidate` button skips it. Pass `null` to remove the validator.
 */
export const setLumenFormValidator = (
  form: HTMLFormElement,
  validator: LumenFormValidator | null,
  options: LumenFormValidatorOptions = {}
): void => {
  readFormRules(form)?.release()

  setFormRules(form, validator ? createRules(form, validator, options) : undefined)
}

/**
 * Runs the validator {@link setLumenFormValidator} gave a form, so `checkValidity()` and
 * `readLumenFormValidationErrors` include its field errors. Returns the errors no control can show:
 * form messages, and fields without an editable control.
 */
export const runLumenFormValidator = (form: HTMLFormElement): LumenFormErrors => {
  const rules = readFormRules(form)

  if (!rules) return emptyFormErrors()

  rules.run()

  return linkLumenFormErrors(form, rules.unplaced)
}
