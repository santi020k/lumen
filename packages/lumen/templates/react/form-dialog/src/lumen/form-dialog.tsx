import { type LumenFormErrorInput, type LumenFormErrors, normalizeLumenFormErrors } from '@santi020k/lumen-core'
import {
  AlertDialog,
  Button,
  Dialog,
  DialogBody,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  ErrorSummary,
  Form
} from '@santi020k/lumen-react'
import type { ReactNode, SyntheticEvent } from 'react'
import { useId, useLayoutEffect, useRef, useState } from 'react'

export interface FormDialogRecipeProps {
  cancelLabel: string
  children: (state: { errors: LumenFormErrors; pending: boolean }) => ReactNode
  description?: ReactNode
  /** Shown when `submit` throws. The dialog stays open and keeps every entered value. */
  failureMessage: string
  open: boolean
  submitLabel: string
  /** Receives the submitted values. Return field or form errors to keep the dialog open. */
  submit: (values: FormData) => Promise<LumenFormErrorInput | undefined>
  summaryHeading: string
  title: ReactNode
  /** `destructive` uses an alert dialog and a destructive submit button, and ignores outside presses. */
  variant?: 'default' | 'destructive'
  onOpenChange: (open: boolean) => void
  onSuccess?: () => void
}

const emptyErrors: LumenFormErrors = { fields: [], form: [] }

type NativeControl = HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement

const isInvalidControl = (element: Element): element is NativeControl =>
  (element instanceof HTMLInputElement ||
    element instanceof HTMLTextAreaElement ||
    element instanceof HTMLSelectElement) &&
  element.willValidate &&
  !element.validity.valid

/**
 * A form inside a modal dialog. While a request is pending the dialog cannot be dismissed and its
 * actions are disabled; failures keep it open with entered values. Requests and idempotency stay in
 * `submit`.
 */
export const FormDialogRecipe = ({
  cancelLabel,
  children,
  description,
  failureMessage,
  open,
  submit,
  submitLabel,
  summaryHeading,
  title,
  variant = 'default',
  onOpenChange,
  onSuccess
}: FormDialogRecipeProps) => {
  const id = useId()
  const titleId = `${id}-title`
  const descriptionId = `${id}-description`
  const formRef = useRef<HTMLFormElement>(null)
  const activeRef = useRef(false)
  const [errors, setErrors] = useState<LumenFormErrors>(emptyErrors)
  const [pending, setPending] = useState(false)
  const [focusErrors, setFocusErrors] = useState(false)
  const destructive = variant === 'destructive'
  const Surface = destructive ? AlertDialog : Dialog

  // Focus moves after React renders the summary and re-enables the controls.
  useLayoutEffect(() => {
    const form = formRef.current

    if (!form || !focusErrors) return

    const targetId = errors.fields.find(item => item.controlId)?.controlId
    const target = targetId ? form.ownerDocument.getElementById(targetId) : null

    if (target instanceof HTMLElement && form.contains(target)) target.focus()
    else form.querySelector<HTMLElement>('[data-ui-error-summary]')?.focus()

    setFocusErrors(false)
  }, [errors, focusErrors])

  const handleSubmit = async (event: SyntheticEvent<HTMLFormElement>): Promise<void> => {
    event.preventDefault()

    if (activeRef.current) return

    const form = event.currentTarget

    if (!form.checkValidity()) {
      const fields = Array.from(form.elements)
        .filter(isInvalidControl)
        .map(element => ({
          controlId: element.id,
          message: element.validationMessage,
          name: element.name || element.id
        }))

      const next = normalizeLumenFormErrors(fields)

      setErrors(next)

      setFocusErrors(true)

      return
    }

    // Capture values before pending UI disables the controls.
    const values = new FormData(form)

    activeRef.current = true

    setPending(true)

    try {
      const next = normalizeLumenFormErrors(await submit(values))

      setErrors(next)

      if (next.fields.length || next.form.length) {
        setFocusErrors(true)

        return
      }

      onOpenChange(false)

      onSuccess?.()
    } catch {
      setErrors({ fields: [], form: [failureMessage] })

      setFocusErrors(true)
    } finally {
      activeRef.current = false

      setPending(false)
    }
  }

  return (
    <Surface
      open={open}
      aria-labelledby={titleId}
      aria-describedby={description ? descriptionId : undefined}
      // A pending request must finish, or fail, before the dialog can close.
      dismissOnEscape={!pending}
      dismissOnOutsidePress={!pending && !destructive}
      onOpenChange={next => {
        if (!next && activeRef.current) return

        if (!next) setErrors(emptyErrors)

        onOpenChange(next)
      }}
    >
      <Form
        ref={formRef}
        noValidate
        status={pending ? 'submitting' : 'idle'}
        onSubmit={event => {
          handleSubmit(event).catch(reportError)
        }}
      >
        <DialogHeader>
          <DialogTitle id={titleId}>{title}</DialogTitle>
          {description ? <p id={descriptionId}>{description}</p> : null}
        </DialogHeader>
        <DialogBody>
          <ErrorSummary id={`${id}-errors`} heading={summaryHeading} errors={errors} />
          {children({ errors, pending })}
        </DialogBody>
        <DialogFooter>
          <Button
            type="button"
            variant="outline"
            disabled={pending}
            onClick={() => {
              setErrors(emptyErrors)

              onOpenChange(false)
            }}
          >
            {cancelLabel}
          </Button>
          <Button type="submit" variant={destructive ? 'destructive' : 'default'} loading={pending}>
            {submitLabel}
          </Button>
        </DialogFooter>
      </Form>
    </Surface>
  )
}
