import {
  belongsToForm,
  findInFormTree,
  hasReturnedError,
  isFormElement,
  isFormHtmlElement,
  isNativeFormControl,
  type NativeFormControl,
  readControlState
} from './form-dom.js'
import {
  adoptRenderedErrors,
  clearReturnedErrors,
  clearStandingErrors,
  collectShownErrors,
  dropSummaryErrors,
  emptyFormErrors,
  hasFormErrors,
  type LumenFormSubmitDetail,
  lumenFormFailureMessage,
  markPendingActions,
  markReturnedErrors,
  readSubmitDetail,
  readSubmitter,
  readVisibleSummary,
  renderFormErrors,
  requestSubmission,
  resolveErrorControls,
  resolveLumenFormErrorFocusTarget,
  settleSubmission,
  syncSummaryEntry
} from './form-errors.js'
import { runLumenFormValidator } from './form-validator.js'
import {
  bindLumenFormBlurValidation,
  flushLumenFormReset,
  handleLumenFormReset,
  isLumenFieldErrorShown,
  type LumenFormErrorInput,
  type LumenFormErrors,
  type LumenFormValidationReason,
  validateLumenFormControl
} from './forms.js'

export { type LumenFormSubmitDetail, linkLumenFormErrors, lumenFormFailureMessage } from './form-errors.js'
export {
  getLumenValidationMessageAttributes,
  type LumenValidationMessageAttributes
} from './form-messages.js'
export {
  type LumenFormValidator,
  type LumenFormValidatorOptions,
  runLumenFormValidator,
  setLumenFormValidator
} from './form-validator.js'

/**
 * Dispatched, bubbling and cancelable, on an enhanced Form after a submit passes validation. Call
 * `waitUntil` while the event dispatches to submit from script: the form stays pending until the
 * promise settles, then shows the errors it resolved with. Without a listener the form submits
 * natively. Read the detail with {@link readLumenFormSubmitDetail}.
 */
export const lumenFormSubmitEventName = 'ui:form-submit'

/**
 * Returns the detail of a {@link lumenFormSubmitEventName} event an enhanced Form dispatched, or
 * undefined for any other event.
 */
export const readLumenFormSubmitDetail = (event: Event): LumenFormSubmitDetail | undefined =>
  event.type === lumenFormSubmitEventName ? readSubmitDetail(event) : undefined

type FormStatus = 'error' | 'idle' | 'submitting' | 'success'

const setStatus = (form: HTMLFormElement, status: FormStatus): void => {
  form.dataset.status = status

  if (status === 'submitting') form.setAttribute('aria-busy', 'true')
  else form.removeAttribute('aria-busy')
}

const getFormControls = (form: HTMLFormElement): NativeFormControl[] =>
  [...form.elements].filter(isNativeFormControl).filter(control => !control.disabled && control.type !== 'hidden')

/** A DialogForm's own controller fills its summary and runs its submission. */
const isDialogForm = (form: HTMLFormElement): boolean => 'uiDialogForm' in form.dataset

const isInView = (element: HTMLElement): boolean => {
  const { bottom, top } = element.getBoundingClientRect()

  return top >= 0 && bottom <= (element.ownerDocument.defaultView?.innerHeight ?? 0)
}

const scrollToElement = (element: HTMLElement): void => {
  if (typeof element.scrollIntoView !== 'function') return

  const view = element.ownerDocument.defaultView

  const reducedMotion =
    typeof view?.matchMedia === 'function' && view.matchMedia('(prefers-reduced-motion: reduce)').matches

  element.scrollIntoView({ behavior: reducedMotion ? 'auto' : 'smooth', block: 'center' })
}

/**
 * Moves focus to a failed form's errors: its visible ErrorSummary, else the first error's control. A
 * DialogForm is short, so its first invalid control comes first unless there is a form-level message.
 * Scrolls only when the target is out of view. Returns false when nothing could take focus.
 */
export const focusLumenFormErrors = (form: HTMLFormElement, errors: LumenFormErrors): boolean => {
  const summary = isDialogForm(form) ? null : readVisibleSummary(form)
  const target = summary ?? resolveLumenFormErrorFocusTarget(form, errors)

  if (!target) return false

  target.focus({ preventScroll: true })

  if (!isInView(target)) scrollToElement(target)

  return true
}

/**
 * Handles a click on an ErrorSummary link: focuses the control it names and scrolls to it, without
 * adding the ID to the page address. Ignores clicks elsewhere and controls of other forms.
 */
export const followLumenFormErrorLink = (form: HTMLFormElement, event: Event): void => {
  const link = isFormElement(event.target) ? event.target.closest('[data-ui-error-summary] a[href^="#"]') : null
  const control = link ? findInFormTree(form, link.getAttribute('href')?.slice(1) ?? '') : null

  if (event.defaultPrevented || !isFormHtmlElement(control) || !belongsToForm(form, control)) return

  event.preventDefault()

  control.focus({ preventScroll: true })

  scrollToElement(control)
}

const checkControl = (form: HTMLFormElement, control: NativeFormControl, reason: LumenFormValidationReason): void => {
  const marked = control.dataset.uiValidationInvalid === 'true' || hasReturnedError(control)
  const valid = validateLumenFormControl(control, form)

  if (marked && !hasReturnedError(control)) syncSummaryEntry(form, control)

  // The control was already reported invalid; only a fix is news while someone types.
  if (reason === 'edit' && !valid) return

  form.dispatchEvent(
    new CustomEvent(valid ? 'ui:valid' : 'ui:invalid', {
      bubbles: true,
      detail: valid ? { control, form } : { control, controls: [control], form }
    })
  )
}

const replacesPage = (form: HTMLFormElement, submitter: HTMLElement | null): boolean => {
  const method = submitter?.getAttribute('formmethod') ?? form.getAttribute('method') ?? ''
  const target = submitter?.getAttribute('formtarget') ?? form.getAttribute('target') ?? ''

  return method.toLowerCase() !== 'dialog' && ['', '_parent', '_self', '_top'].includes(target.toLowerCase())
}

// Forms the browser is submitting. The back/forward cache restores the page as it was left.
const submittedForms = new Set<HTMLFormElement>()
const restoredViews = new WeakSet<Window>()

const releaseRestoredForms = (event: PageTransitionEvent): void => {
  if (!event.persisted) return

  for (const form of submittedForms) setStatus(form, 'idle')

  submittedForms.clear()
}

const trackNativeSubmission = (form: HTMLFormElement): void => {
  const view = form.ownerDocument.defaultView

  submittedForms.add(form)

  if (!view || restoredViews.has(view)) return

  restoredViews.add(view)

  view.addEventListener('pageshow', releaseRestoredForms)
}

/**
 * Runs the whole Form workflow on a `<form>`. The Astro runtime and Elements call it for every
 * `data-ui-form`; calling it again does nothing.
 *
 * - A control validates when it loses focus, and again on every edit while its error shows.
 * - A failed submit fills the form's ErrorSummary and focuses it, or focuses the first invalid
 *   control when there is no summary. Entries leave the summary as their controls are fixed.
 * - A valid submit dispatches {@link lumenFormSubmitEventName}. A listener that calls `waitUntil`
 *   keeps the form pending: it is `aria-busy`, its submit buttons load and repeated submits do
 *   nothing. Resolved errors go to their fields by name and to the summary, a rejection shows
 *   `data-failure-message`, and success sets `data-status="success"` until the next edit.
 * - Without a listener the form submits natively, as it does without JavaScript.
 *
 * Errors the page rendered on its fields join the same workflow, so each one clears when its value
 * changes. {@link setLumenFormValidator} adds rules that involve more than one field. Form-level
 * messages need an ErrorSummary inside the form.
 */
export const enhanceLumenForm = (form: HTMLFormElement): void => {
  let movingFocus = false

  bindLumenFormBlurValidation(
    form,
    (control, reason) => {
      // Moving focus to the errors blurs a control the submit has just validated.
      if (!movingFocus) checkControl(form, control, reason)
    },
    {
      onSettled: errors => {
        dropSummaryErrors(form, errors)
      }
    }
  )

  if (form.dataset.uiFormBound === 'true') return

  form.dataset.uiFormBound = 'true'

  form.noValidate = true

  adoptRenderedErrors(form, isLumenFieldErrorShown)

  let attempts = 0
  let pending = false
  let summaryFilled = false
  let returnedControls: HTMLElement[] = []

  const focusErrors = (errors: LumenFormErrors): void => {
    movingFocus = true

    try {
      focusLumenFormErrors(form, errors)
    } finally {
      movingFocus = false
    }
  }

  const showSummary = (errors: LumenFormErrors): void => {
    // Leave a summary the page rendered alone until this workflow has something to say.
    if (!summaryFilled && !hasFormErrors(errors)) return

    summaryFilled = hasFormErrors(errors)

    renderFormErrors(form, errors)
  }

  const settle = async (
    results: readonly PromiseLike<LumenFormErrorInput>[],
    release: () => void,
    submitted: Map<NativeFormControl, string>
  ): Promise<void> => {
    const result = await settleSubmission(results, () => form.dataset.failureMessage?.trim() || lumenFormFailureMessage)

    release()

    // A listener may have reset the form while it waited; finish that before showing the result.
    flushLumenFormReset(form)

    pending = false

    const current = [...form.elements].filter(isNativeFormControl)
    const unchanged = (control: HTMLElement) =>
      !isNativeFormControl(control) || submitted.get(control) === readControlState(control)
    const changed = current.length !== submitted.size || !current.every(unchanged)
    const errors = changed
      ? {
          form: result.form,
          fields: result.fields.filter(error => {
            const targets = resolveErrorControls(form, error)
            return targets.length
              ? targets.every(unchanged)
              : ![...submitted.keys()].some(control => control.name === error.name)
          })
        }
      : result

    if (!hasFormErrors(errors)) {
      setStatus(form, changed ? 'idle' : 'success')

      return
    }

    setStatus(form, 'error')

    const returned = markReturnedErrors(form, errors)

    returnedControls = returned.controls

    showSummary(returned.errors)

    focusErrors(returned.errors)
  }

  const wait = (
    results: readonly PromiseLike<LumenFormErrorInput>[],
    submitted: Map<NativeFormControl, string>
  ): void => {
    pending = true

    // A new attempt starts without the last one's errors, even when the page rendered them.
    clearStandingErrors(form)
    clearReturnedErrors(returnedControls)

    returnedControls = []
    summaryFilled = true

    showSummary(emptyFormErrors())

    setStatus(form, 'submitting')

    settle(results, markPendingActions(form), submitted).catch(reportError)
  }

  form.addEventListener('click', event => {
    followLumenFormErrorLink(form, event)
  })

  form.addEventListener('submit', event => {
    flushLumenFormReset(form)

    if (pending || form.dataset.status === 'submitting') {
      event.preventDefault()

      return
    }

    const submitter = readSubmitter(event)
    const controls = getFormControls(form)

    // A `formnovalidate` button, such as Save draft, submits whatever is there.
    const validates = !submitter?.hasAttribute('formnovalidate')

    // First, so each control reports what the form's own validator says about it.
    const unplaced = validates ? runLumenFormValidator(form) : emptyFormErrors()
    const invalidControls = validates ? controls.filter(control => !validateLumenFormControl(control, form)) : []
    const [firstInvalid] = invalidControls

    if (firstInvalid || hasFormErrors(unplaced)) {
      event.preventDefault()

      setStatus(form, 'error')

      const shown = collectShownErrors(form, controls, invalidControls)
      const errors: LumenFormErrors = { fields: [...shown.fields, ...unplaced.fields], form: unplaced.form }

      // Before the event, so a listener that writes its own summary has the last word.
      if (!isDialogForm(form)) showSummary(errors)

      form.dispatchEvent(
        new CustomEvent('ui:invalid', {
          bubbles: true,
          detail: { ...(firstInvalid ? { control: firstInvalid } : {}), controls: invalidControls, form }
        })
      )

      const summarized = readVisibleSummary(form) !== null

      focusErrors(errors)

      // A FieldError already shows the message; the browser's bubble would repeat it beside the field.
      if (firstInvalid && !summarized && !isLumenFieldErrorShown(firstInvalid)) firstInvalid.reportValidity()

      return
    }

    form.dispatchEvent(
      new CustomEvent('ui:valid', {
        bubbles: true,
        detail: { controls, form }
      })
    )

    if (!isDialogForm(form) && !event.defaultPrevented) {
      // Listeners can edit the form synchronously while handling the submission.
      const submitted = new Map(
        [...form.elements].filter(isNativeFormControl).map(control => [control, readControlState(control)] as const)
      )
      const { proceed, results } = requestSubmission(lumenFormSubmitEventName, form, submitter)

      if (results.length) {
        event.preventDefault()

        wait(results, submitted)

        return
      }

      if (!proceed) {
        event.preventDefault()

        setStatus(form, 'idle')

        return
      }
    }

    setStatus(form, 'submitting')

    const attempt = ++attempts

    const release = (): void => {
      if (pending || attempt !== attempts || form.dataset.status !== 'submitting') return

      // Another listener took over, or the page stays open behind the result.
      if (event.defaultPrevented || !replacesPage(form, submitter)) setStatus(form, 'idle')
    }

    queueMicrotask(release)

    // A DialogForm's controller settles the status itself.
    if (isDialogForm(form)) return

    // The microtask above runs between the listeners of a real submit, before an application's own
    // listener can cancel it. The next task sees the final answer.
    globalThis.setTimeout(() => {
      release()

      if (form.dataset.status === 'submitting' && !pending) trackNativeSubmission(form)
    })
  })

  const startOver = (): void => {
    if (form.dataset.status === 'success') setStatus(form, 'idle')
  }

  form.addEventListener('input', startOver)
  form.addEventListener('change', startOver)

  form.addEventListener('reset', event => {
    handleLumenFormReset(form, event, () => {
      if (!pending) setStatus(form, 'idle')

      if (!isDialogForm(form)) showSummary(emptyFormErrors())
    })
  })
}
