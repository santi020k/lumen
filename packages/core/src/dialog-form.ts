import { setLumenDialogDismissLock } from './dialog-dismiss-lock.js'
import {
  clearReturnedErrors,
  emptyFormErrors,
  hasFormErrors,
  type LumenFormSubmitDetail,
  lumenFormFailureMessage,
  markPendingActions,
  markReturnedErrors,
  readLumenFormValidationErrors,
  readSubmitDetail,
  readSubmitter,
  renderFormErrors,
  requestSubmission,
  resolveLumenFormErrorFocusTarget,
  settleSubmission
} from './form-errors.js'
import { readFormRules } from './form-rules.js'
import { runLumenFormValidator } from './form-validator.js'
import type { LumenFormErrorInput, LumenFormErrors } from './forms.js'

export {
  isLumenDialogDismissLocked,
  lumenDialogDismissLockAttribute,
  setLumenDialogDismissLock
} from './dialog-dismiss-lock.js'
export { readLumenFormValidationErrors, resolveLumenFormErrorFocusTarget } from './form-errors.js'

/**
 * Dispatched, bubbling and cancelable, on a DialogForm's `<form>` after a submit passes validation.
 * Call `waitUntil` while the event dispatches to keep the dialog open until the request settles;
 * without it the form submits natively. Read the detail as {@link LumenDialogFormSubmitDetail}.
 */
export const lumenDialogFormSubmitEventName = 'ui:dialog-form-submit'

/** Default message a DialogForm shows when its submission throws or rejects. */
export const lumenDialogFormFailureMessage = lumenFormFailureMessage

/**
 * The submitted form, its submitter and values, and `waitUntil`. Waiting keeps the dialog open and
 * locked until the result settles: errors keep it open and show there, nothing closes it, and a
 * rejection shows the failure message.
 */
export type LumenDialogFormSubmitDetail = LumenFormSubmitDetail

/**
 * Returns the detail of a {@link lumenDialogFormSubmitEventName} event a DialogForm dispatched, or
 * undefined for any other event.
 */
export const readLumenDialogFormSubmitDetail = (event: Event): LumenDialogFormSubmitDetail | undefined =>
  event.type === lumenDialogFormSubmitEventName ? readSubmitDetail(event) : undefined

const surfaceSelector = 'dialog, [data-ui-dialog], [data-ui-alert-dialog], [data-ui-drawer], [data-ui-sheet]'

const readControls = (detail: unknown): unknown[] | undefined => {
  if (typeof detail !== 'object' || detail === null || !('controls' in detail)) return undefined

  return Array.isArray(detail.controls) ? detail.controls : undefined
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
 *   the summary when there is a form-level message, else to the first error's control. Resolved
 *   field errors also mark their controls
 *   `aria-invalid` and show in their Field's FieldError until the control's value changes or
 *   the next attempt starts. A rejection shows the failure message and keeps every value.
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
  // errors in a form that skips native validation. It returns the errors linked to their controls.
  const showErrors = (errors: LumenFormErrors, mark = false): LumenFormErrors => {
    clearReturnedErrors(markedControls)

    const marked = mark ? markReturnedErrors(form, errors) : { controls: [], errors }

    markedControls = marked.controls

    renderFormErrors(form, marked.errors)

    return marked.errors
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
    const errors = await settleSubmission(results, getFailureMessage)

    if (destroyed) return

    setPending(false)

    if (!hasFormErrors(errors)) {
      setStatus('idle')

      showErrors(emptyFormErrors())

      closeSurface(surface)

      return
    }

    setStatus('error')

    resolveLumenFormErrorFocusTarget(form, showErrors(errors, true))?.focus()
  }

  // Before the form's own listeners validate: a new attempt starts without the last returned errors.
  root.addEventListener(
    'submit',
    event => {
      if (event.target !== form || pending) return

      showErrors(emptyFormErrors())

      validating = true
    },
    { capture: true, signal }
  )

  form.addEventListener(
    'ui:invalid',
    event => {
      if (!validating) return

      const controls = readControls('detail' in event ? event.detail : undefined)

      if (!controls) return

      const { fields } = readLumenFormValidationErrors(form, controls)
      const unplaced = readFormRules(form)?.unplaced ?? emptyFormErrors()

      showErrors({ fields: [...fields, ...unplaced.fields], form: unplaced.form })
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

      const submitter = readSubmitter(event)

      // Without the Form workflow, a form that skips native validation still has to be valid.
      if (form.noValidate && !submitter?.hasAttribute('formnovalidate')) {
        const unplaced = runLumenFormValidator(form)

        if (!form.checkValidity() || hasFormErrors(unplaced)) {
          event.preventDefault()

          setStatus('error')

          const { fields } = readLumenFormValidationErrors(form)
          const errors = showErrors({ fields: [...fields, ...unplaced.fields], form: unplaced.form }, true)

          resolveLumenFormErrorFocusTarget(form, errors)?.focus()

          return
        }
      }

      const { proceed, results } = requestSubmission(lumenDialogFormSubmitEventName, form, submitter)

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

      showErrors(emptyFormErrors())
    },
    { signal }
  )

  form.addEventListener(
    'reset',
    () => {
      if (!pending) showErrors(emptyFormErrors())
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
