import {
  type LumenFormErrorInput,
  type LumenFormErrors,
  type LumenSchemaIssue,
  normalizeLumenFormErrors,
  normalizeLumenSchemaIssues
} from '@santi020k/lumen-core'
import { Alert, ErrorSummary, Form } from '@santi020k/lumen-react'
import type { ReactNode, SyntheticEvent } from 'react'
import { useLayoutEffect, useRef, useState } from 'react'

type SchemaResult<Output> =
  | { readonly issues?: undefined; readonly value: Output }
  | { readonly issues: readonly LumenSchemaIssue[] }

/**
 * The Standard Schema surface this recipe reads. Zod, Valibot and ArkType schemas implement it, so
 * no schema library is imported here: pass your schema as-is.
 */
export interface SchemaFormSchema<Output> {
  readonly '~standard': {
    readonly validate: (value: unknown) => Promise<SchemaResult<Output>> | SchemaResult<Output>
  }
}

export interface SchemaFormState {
  errors: LumenFormErrors
  /** The first message for a field name, to pass to FieldError and aria-invalid. */
  fieldError: (name: string) => string | undefined
  pending: boolean
}

export interface SchemaFormRecipeProps<Output> {
  children: (state: SchemaFormState) => ReactNode
  failureMessage: string
  id: string
  label: string
  schema: SchemaFormSchema<Output>
  /** Receives validated, typed values. Return server field errors to show them in place. */
  submit: (values: Output) => Promise<LumenFormErrorInput | undefined>
  successMessage: string
  summaryHeading: string
  /** Maps the form to the schema input. Defaults to one string or File per field name. */
  toInput?: (form: HTMLFormElement) => unknown
  onFailure?: (error: unknown) => void
}

const emptyErrors: LumenFormErrors = { fields: [], form: [] }

const defaultInput = (form: HTMLFormElement): Record<string, FormDataEntryValue> =>
  Object.fromEntries(new FormData(form))

// Links a schema path such as `email` to the control with that name, so summary links and focus work.
const controlIdFor = (form: HTMLFormElement, name: string): string | undefined => {
  const control = form.elements.namedItem(name)

  return control instanceof HTMLElement && control.id ? control.id : undefined
}

/** Schema rules, requests, authorization and idempotency stay in the supplied schema and callbacks. */
export const SchemaFormRecipe = <Output,>({
  children,
  failureMessage,
  id,
  label,
  schema,
  submit,
  successMessage,
  summaryHeading,
  toInput = defaultInput,
  onFailure
}: SchemaFormRecipeProps<Output>) => {
  const formRef = useRef<HTMLFormElement>(null)
  const activeRef = useRef(false)
  const attemptedRef = useRef(false)
  const runRef = useRef(0)
  // Read through a function: the request flag changes while validation awaits.
  const isActive = (): boolean => activeRef.current
  const [errors, setErrors] = useState<LumenFormErrors>(emptyErrors)
  const [pending, setPending] = useState(false)
  const [succeeded, setSucceeded] = useState(false)
  const [focusErrors, setFocusErrors] = useState(false)

  useLayoutEffect(() => {
    const form = formRef.current

    if (!form || !focusErrors) return

    const targetId = errors.fields.find(item => item.controlId)?.controlId
    const target = targetId ? form.ownerDocument.getElementById(targetId) : null

    if (target instanceof HTMLElement && form.contains(target)) target.focus()
    else form.querySelector<HTMLElement>('[data-ui-error-summary]')?.focus()

    setFocusErrors(false)
  }, [errors, focusErrors])

  // Standard Schema validators may answer synchronously or asynchronously.
  const validate = (form: HTMLFormElement): Promise<SchemaResult<Output>> =>
    Promise.resolve(schema['~standard'].validate(toInput(form)))

  const toErrors = (form: HTMLFormElement, issues: readonly LumenSchemaIssue[]): LumenFormErrors =>
    normalizeLumenSchemaIssues(issues, name => controlIdFor(form, name))

  // After the first attempt, edits re-run the schema so fixed fields clear without another submit.
  // A validator that throws or rejects becomes a form-level message instead of an unhandled rejection.
  const revalidate = async (form: HTMLFormElement): Promise<void> => {
    if (!attemptedRef.current || activeRef.current) return

    const run = ++runRef.current

    try {
      const result = await validate(form)

      if (run !== runRef.current || isActive()) return

      setErrors(result.issues ? toErrors(form, result.issues) : emptyErrors)
    } catch (error) {
      if (run !== runRef.current || isActive()) return

      setErrors({ fields: [], form: [failureMessage] })

      onFailure?.(error)
    }
  }

  const handleSubmit = async (event: SyntheticEvent<HTMLFormElement>): Promise<void> => {
    event.preventDefault()

    if (activeRef.current) return

    const form = event.currentTarget

    activeRef.current = true

    attemptedRef.current = true

    runRef.current++

    setSucceeded(false)

    try {
      const result = await validate(form)

      if (result.issues) {
        setErrors(toErrors(form, result.issues))

        setFocusErrors(true)

        return
      }

      setErrors(emptyErrors)

      setPending(true)

      const serverErrors = normalizeLumenFormErrors(await submit(result.value))

      const fields = serverErrors.fields.map(item => {
        if (item.controlId) return item

        const controlId = controlIdFor(form, item.name)

        return controlId ? { ...item, controlId } : item
      })

      const next = { fields, form: serverErrors.form }

      setErrors(next)

      if (next.fields.length || next.form.length) setFocusErrors(true)
      else setSucceeded(true)
    } catch (error) {
      setErrors({ fields: [], form: [failureMessage] })

      setFocusErrors(true)

      onFailure?.(error)
    } finally {
      activeRef.current = false

      setPending(false)
    }
  }

  const fieldError = (name: string): string | undefined => errors.fields.find(item => item.name === name)?.message

  return (
    <Form
      ref={formRef}
      id={id}
      aria-label={label}
      noValidate
      status={pending ? 'submitting' : 'idle'}
      onSubmit={event => {
        handleSubmit(event).catch(reportError)
      }}
      onChange={event => {
        revalidate(event.currentTarget).catch(reportError)
      }}
      onReset={event => {
        if (activeRef.current) {
          event.preventDefault()

          return
        }

        attemptedRef.current = false

        runRef.current++

        setErrors(emptyErrors)

        setSucceeded(false)
      }}
    >
      <ErrorSummary id={`${id}-errors`} heading={summaryHeading} errors={errors} />
      {children({ errors, fieldError, pending })}
      {succeeded && <Alert role="status">{successMessage}</Alert>}
    </Form>
  )
}
