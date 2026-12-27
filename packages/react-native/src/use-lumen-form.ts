import {
  type LumenFormErrorInput,
  type LumenFormErrors,
  type LumenFormStatus,
  normalizeLumenFormErrors
} from '@santi020k/lumen-core/forms'
import { useCallback, useEffect, useRef, useState } from 'react'

import { nativeLabels } from './native-labels.generated.js'

type FormAction = (signal: AbortSignal) => LumenFormErrorInput | Promise<LumenFormErrorInput> | Promise<void>

export interface LumenFormOptions {
  /** Localized message for a thrown error. Rejections never expose exception text. */
  failureMessage: string
  /** Return field or form errors to keep the draft open. Resolve with no errors on success. */
  submit: FormAction
  /** Check the current draft, including rules that depend on more than one value. */
  validate?: FormAction
}

interface FormSnapshot {
  errors: LumenFormErrors
  status: LumenFormStatus
}

export interface LumenFormState extends FormSnapshot {
  /** Call with the changed field's name alongside the host's value update. */
  edit: (name: string) => void
  /** Spread these props on LumenFieldGroup to show the first message for a field. */
  field: (name: string) => { errorMessage?: string }
  pending: boolean
  /** Cancel the attempt and clear messages. The caller owns the draft. */
  reset: () => void
  /** True only for a successful submission of the current draft. */
  submit: () => Promise<boolean>
}

const snapshot = (status: LumenFormStatus): FormSnapshot => ({
  errors: { fields: [], form: [] },
  status
})

const hasErrors = (errors: LumenFormErrors): boolean => errors.fields.length > 0 || errors.form.length > 0

const readResult = (result: Awaited<ReturnType<FormAction>>): LumenFormErrors =>
  normalizeLumenFormErrors(typeof result === 'object' ? result : null)

/** Runs one attempt at a time. Editing, resetting or unmounting invalidates even a non-cancellable save. */
export const useLumenForm = ({ failureMessage, submit: save, validate }: LumenFormOptions): LumenFormState => {
  const [state, setState] = useState(() => snapshot('idle'))
  const attempt = useRef<AbortController | null>(null)

  const cancel = useCallback(() => {
    const current = attempt.current
    attempt.current = null
    current?.abort()
  }, [])

  useEffect(() => cancel, [cancel])

  const reset = useCallback(() => {
    cancel()
    setState(snapshot('idle'))
  }, [cancel])

  const edit = useCallback(
    (name: string) => {
      cancel()
      const key = name.trim()
      setState(previous => {
        if (previous.status === 'idle') return previous
        const fields = previous.errors.fields.filter(error => error.name !== key)
        const errors = { fields, form: previous.errors.form }
        return { errors, status: hasErrors(errors) ? 'error' : 'idle' }
      })
    },
    [cancel]
  )

  const submit = useCallback(async (): Promise<boolean> => {
    // The ref closes the gap between two presses before React commits the pending state.
    if (attempt.current) return false
    const controller = new AbortController()
    attempt.current = controller
    const { signal } = controller

    try {
      if (validate) {
        setState(snapshot('validating'))
        const errors = readResult(await validate(signal))
        if (signal.aborted) return false
        if (hasErrors(errors)) {
          setState({ errors, status: 'error' })
          return false
        }
      }

      setState(snapshot('submitting'))
      const errors = readResult(await save(signal))
      if (signal.aborted) return false
      const success = !hasErrors(errors)
      setState({ errors, status: success ? 'success' : 'error' })
      return success
    } catch {
      if (!signal.aborted) {
        const message = failureMessage.trim() || nativeLabels.retry.en
        setState({ errors: { fields: [], form: [message] }, status: 'error' })
      }
      return false
    } finally {
      if (attempt.current === controller) attempt.current = null
    }
  }, [failureMessage, save, validate])

  return {
    ...state,
    edit,
    field: name => {
      const errorMessage = state.errors.fields.find(error => error.name === name.trim())?.message
      return errorMessage ? { errorMessage } : {}
    },
    pending: state.status === 'validating' || state.status === 'submitting',
    reset,
    submit
  }
}
