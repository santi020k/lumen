'use client'

import { readLumenFormValidationErrors } from '@santi020k/lumen-core/dialog-form'
import {
  followLumenFormErrorLink,
  type LumenFormValidator,
  linkLumenFormErrors,
  runLumenFormValidator,
  setLumenFormValidator
} from '@santi020k/lumen-core/form-controller'
import {
  bindLumenFormBlurValidation,
  flushLumenFormReset,
  isLumenFieldErrorShown,
  type LumenFieldError,
  type LumenFormErrorInput,
  type LumenFormErrors,
  type LumenFormStatus,
  type LumenFormValidationReason,
  normalizeLumenFormErrors,
  setLumenFieldValidity
} from '@santi020k/lumen-core/forms'
import {
  type RefObject,
  type SubmitEvent,
  useCallback,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState
} from 'react'

import type { FormContextValue } from './form-context.js'

export type FormSubmit = (values: FormData) => PromiseLike<LumenFormErrorInput>

type FormControl = HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement

const emptyErrors: LumenFormErrors = { fields: [], form: [] }

const hasErrors = (errors: LumenFormErrors): boolean => errors.fields.length > 0 || errors.form.length > 0

const isFormControl = (element: Element | null): element is FormControl =>
  element?.matches('input, select, textarea') ?? false

const getSubmitter = (event: Event): HTMLElement | null => {
  const submitter = 'submitter' in event ? event.submitter : null

  return submitter instanceof HTMLElement ? submitter : null
}

const readValues = (form: HTMLFormElement, submitter: HTMLElement | null): FormData => {
  if (submitter) {
    try {
      return new FormData(form, submitter)
    } catch {
      // A submitter the form doesn't own can't add its value.
    }
  }

  return new FormData(form)
}

const isSameError = (first: LumenFieldError, second: LumenFieldError): boolean =>
  first.name === second.name && first.message === second.message

/** Drops the errors `validate` stopped reporting that no control could check again by itself. */
const withoutErrors = (errors: LumenFormErrors, settled: LumenFormErrors): LumenFormErrors => ({
  fields: errors.fields.filter(error => !settled.fields.some(item => isSameError(item, error))),
  form: errors.form.filter(message => !settled.form.includes(message))
})

interface FormErrorState {
  errors: LumenFormErrors
  /** The names the last attempt reported; a field that only lost focus isn't one of them. */
  reported: ReadonlySet<string>
  /** The names whose message came from `submit` or `errors`, so it holds until the value changes. */
  returned: ReadonlySet<string>
}

const namesOf = (errors: LumenFormErrors): ReadonlySet<string> => new Set(errors.fields.map(error => error.name))

const noErrors: FormErrorState = { errors: emptyErrors, reported: new Set(), returned: new Set() }

const returnedState = (errors: LumenFormErrors): FormErrorState => {
  const names = namesOf(errors)

  return { errors, reported: names, returned: names }
}

const describesControl = (error: LumenFieldError, control: FormControl): boolean =>
  error.name === (control.name || control.id) || (error.controlId !== undefined && error.controlId === control.id)

/** Orders field errors as their controls appear; errors that match no control go last. */
const inDocumentOrder = (form: HTMLFormElement, fields: readonly LumenFieldError[]): LumenFieldError[] => {
  const controls = [...form.elements].filter(isFormControl)

  const position = (error: LumenFieldError): number => {
    const index = controls.findIndex(control => describesControl(error, control))

    return index === -1 ? controls.length : index
  }

  return [...fields].sort((first, second) => position(first) - position(second))
}

const applyCheck = (
  state: FormErrorState,
  form: HTMLFormElement,
  control: FormControl,
  reason: LumenFormValidationReason,
  next: LumenFieldError | undefined
): FormErrorState => {
  const current = state.errors.fields.find(error => describesControl(error, control))

  if (!current && !next) return state

  // "That email is taken" stays true while the value it was about hasn't changed.
  if (current && !next && reason === 'blur' && state.returned.has(current.name)) return state

  const kept = state.errors.fields.filter(error => !describesControl(error, control))
  const returned = new Set(state.returned)

  if (current) returned.delete(current.name)

  return {
    errors: {
      fields: next
        ? inDocumentOrder(form, [...kept, { ...next, ...(current?.controlId ? { controlId: current.controlId } : {}) }])
        : kept,
      form: state.errors.form
    },
    reported: state.reported,
    returned
  }
}

/**
 * Shows errors on fields that render their own label and FieldError, the way the Astro runtime does.
 * A field that already shows a message, such as a labelled Field, keeps the one React rendered.
 */
const useFieldMarks = (formRef: RefObject<HTMLFormElement | null>, errors: LumenFormErrors): void => {
  useLayoutEffect(() => {
    const form = formRef.current

    if (!form) return

    const marks = new Map<FormControl, string>()

    for (const control of [...form.elements].filter(isFormControl)) {
      const error = errors.fields.find(item => describesControl(item, control))

      if (error && control.type !== 'hidden' && !isLumenFieldErrorShown(control)) marks.set(control, error.message)
    }

    for (const [control, message] of marks) setLumenFieldValidity(control, true, message)

    return () => {
      for (const control of marks.keys()) setLumenFieldValidity(control, false)
    }
  }, [errors, formRef])
}

/** Without a summary or FieldError to show the message, the browser reports it itself. */
const reportHiddenError = (form: HTMLFormElement): void => {
  if (form.querySelector('[data-ui-error-summary]:not([hidden])')) return

  const control = [...form.elements].filter(isFormControl).find(item => item.willValidate && !item.validity.valid)

  if (control && !isLumenFieldErrorShown(control)) control.reportValidity()
}

export interface ManagedFormOptions {
  failureMessage: string
  /** Moves focus after a failed attempt, once the errors are on the page. */
  focusErrors: (form: HTMLFormElement, errors: LumenFormErrors) => void
  initialErrors?: LumenFormErrors
  /** Runs around a pending `submit`. */
  onPendingChange?: (form: HTMLFormElement, pending: boolean) => void
  onSuccess: (form: HTMLFormElement) => void
  submit: FormSubmit | undefined
  /** Rules that involve more than one field. */
  validate: LumenFormValidator | undefined
  /** Checks a control when it loses focus, not only once its error shows. */
  validateOnBlur: boolean
}

export interface ManagedFormController {
  clear: () => void
  context: FormContextValue
  formRef: RefObject<HTMLFormElement | null>
  handleSubmit: (event: SubmitEvent<HTMLFormElement>) => void
  pendingRef: RefObject<boolean>
  /** Replaces the errors with ones the page received, optionally moving focus to them. */
  receive: (errors: LumenFormErrors, focus: boolean) => void
}

/** Validation, submission and error state shared by Form and DialogForm. */
export const useManagedForm = ({
  failureMessage,
  focusErrors,
  initialErrors = emptyErrors,
  onPendingChange,
  onSuccess,
  submit,
  validate,
  validateOnBlur
}: ManagedFormOptions): ManagedFormController => {
  const formRef = useRef<HTMLFormElement | null>(null)
  const pendingRef = useRef(false)
  const [state, setState] = useState<FormErrorState>(() => returnedState(initialErrors))
  const [pending, setPending] = useState(false)
  const [succeeded, setSucceeded] = useState(false)
  const [focusRequested, setFocusRequested] = useState(false)
  const stateRef = useRef(state)
  const rulesRef = useRef({ failureMessage, validate })
  const hasRules = validate !== undefined

  useLayoutEffect(() => {
    stateRef.current = state
  }, [state])

  useLayoutEffect(() => {
    rulesRef.current = { failureMessage, validate }
  }, [failureMessage, validate])

  // Registers once: a validator written inline is a new function on every render.
  useLayoutEffect(() => {
    const form = formRef.current

    if (!form || !hasRules) return

    setLumenFormValidator(form, values => rulesRef.current.validate?.(values), {
      failureMessage: () => rulesRef.current.failureMessage
    })

    return () => {
      setLumenFormValidator(form, null)
    }
  }, [hasRules])

  // Without script the browser validates and submits natively; once hydrated, the form validates.
  useLayoutEffect(() => {
    const form = formRef.current

    if (!form) return

    form.noValidate = true

    const isReported = (control: FormControl): boolean =>
      stateRef.current.errors.fields.some(error => describesControl(error, control))

    bindLumenFormBlurValidation(
      form,
      (control, reason) => {
        // A read-only control takes no part in validation, so leaving it says nothing about its error.
        if (!control.willValidate || (!validateOnBlur && !isReported(control))) return

        const [next] = readLumenFormValidationErrors(form, [control]).fields

        setState(current => applyCheck(current, form, control, reason, next))
      },
      {
        hasError: isReported,
        onSettled: settled => {
          setState(current => ({ ...current, errors: withoutErrors(current.errors, settled) }))
        }
      }
    )

    const startOver = (): void => {
      setSucceeded(false)
    }

    form.addEventListener('input', startOver)
    form.addEventListener('change', startOver)

    return () => {
      form.removeEventListener('input', startOver)
      form.removeEventListener('change', startOver)
    }
  }, [validateOnBlur])

  // Listens above React's own root, so an `onClick` that prevents the default keeps the link native.
  useEffect(() => {
    const form = formRef.current
    const root = form?.getRootNode()

    if (!form || !root) return

    const followLink = (event: Event): void => {
      followLumenFormErrorLink(form, event)
    }

    root.addEventListener('click', followLink)

    return () => {
      root.removeEventListener('click', followLink)
    }
  }, [])

  useFieldMarks(formRef, state.errors)

  // Errors returned by name learn which control they belong to once it is on the page.
  useLayoutEffect(() => {
    const form = formRef.current

    if (!form) return

    const linked = linkLumenFormErrors(form, state.errors)

    if (linked !== state.errors) setState(current => ({ ...current, errors: linked }))
  }, [state.errors])

  // Focus moves after React renders the summary and re-enables the actions.
  useLayoutEffect(() => {
    const form = formRef.current

    if (!form || !focusRequested) return

    focusErrors(form, linkLumenFormErrors(form, state.errors))

    reportHiddenError(form)

    setFocusRequested(false)
  }, [focusErrors, focusRequested, state.errors])

  const settle = async (request: FormSubmit, values: FormData, form: HTMLFormElement): Promise<void> => {
    let next: LumenFormErrors

    try {
      next = normalizeLumenFormErrors(await request(values))
    } catch {
      next = { fields: [], form: [failureMessage] }
    } finally {
      pendingRef.current = false

      onPendingChange?.(form, false)

      setPending(false)
    }

    if (hasErrors(next)) {
      setState(returnedState(next))

      setFocusRequested(true)

      return
    }

    setState(noErrors)

    setSucceeded(true)

    onSuccess(form)
  }

  const handleSubmit = (event: SubmitEvent<HTMLFormElement>): void => {
    if (event.defaultPrevented) return

    if (pendingRef.current) {
      event.preventDefault()

      return
    }

    const form = event.currentTarget
    const submitter = getSubmitter(event.nativeEvent)

    flushLumenFormReset(form)

    const validates = !submitter?.hasAttribute('formnovalidate')

    // First, so the native check below includes what `validate` says about each control.
    const unplaced = validates ? runLumenFormValidator(form) : emptyErrors

    if (validates && (!form.checkValidity() || hasErrors(unplaced))) {
      event.preventDefault()

      const { fields } = readLumenFormValidationErrors(form)
      const invalid = { fields: [...fields, ...unplaced.fields], form: unplaced.form }
      const names = namesOf(invalid)

      // An unnamed control can't be listed, so let the browser say what is wrong with it.
      if (!hasErrors(invalid)) {
        form.reportValidity()

        return
      }

      setState(current => {
        const standing = current.errors.fields.filter(
          error => current.returned.has(error.name) && !names.has(error.name)
        )

        const errors = { fields: inDocumentOrder(form, [...invalid.fields, ...standing]), form: invalid.form }

        return { errors, reported: namesOf(errors), returned: new Set(standing.map(error => error.name)) }
      })

      setSucceeded(false)

      setFocusRequested(true)

      return
    }

    setState(noErrors)

    // Without a request the form submits natively, or runs its React action.
    if (!submit) return

    event.preventDefault()

    // Capture values before pending UI disables any control.
    const values = readValues(form, submitter)

    pendingRef.current = true

    onPendingChange?.(form, true)

    setPending(true)

    setSucceeded(false)

    settle(submit, values, form).catch(reportError)
  }

  const context = useMemo((): FormContextValue => {
    const summary = {
      fields: state.errors.fields.filter(error => state.reported.has(error.name)),
      form: state.errors.form
    }

    let status: LumenFormStatus = succeeded ? 'success' : 'idle'

    if (hasErrors(summary)) status = 'error'

    if (pending) status = 'submitting'

    return { errors: state.errors, pending, status, summary }
  }, [pending, state, succeeded])

  const clear = useCallback(() => {
    setState(noErrors)
  }, [])

  return {
    clear,
    context,
    formRef,
    handleSubmit,
    pendingRef,
    receive: (errors, focus) => {
      setState(returnedState(errors))

      setFocusRequested(focus && hasErrors(errors))
    }
  }
}
