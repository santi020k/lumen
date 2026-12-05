import type { LumenFormErrorInput } from '@santi020k/lumen-core'
import {
  AlertDialog,
  Button,
  Dialog,
  DialogBody,
  DialogClose,
  DialogFooter,
  DialogForm,
  type DialogFormState,
  DialogHeader,
  DialogTitle,
  ErrorSummary
} from '@santi020k/lumen-react'
import type { ReactNode } from 'react'
import { useId } from 'react'

export interface FormDialogRecipeProps {
  cancelLabel: string
  children: (state: DialogFormState) => ReactNode
  description?: ReactNode
  /** Shown when `submit` throws. The dialog stays open and keeps every entered value. */
  failureMessage: string
  open: boolean
  submitLabel: string
  /** Receives the submitted values. Return field or form errors to keep the dialog open. */
  submit: (values: FormData) => Promise<LumenFormErrorInput | undefined>
  summaryHeading: string
  title: ReactNode
  /** `destructive` uses an alert dialog, which ignores outside presses, and a destructive submit button. */
  variant?: 'default' | 'destructive'
  onOpenChange: (open: boolean) => void
  onSuccess?: () => void
}

/**
 * A titled form task inside a modal dialog, built on DialogForm. While a request is pending the
 * dialog can't be dismissed and Cancel is disabled; errors and failures keep it open with every
 * entered value. Requests and idempotency stay in `submit`.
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
  const destructive = variant === 'destructive'
  const Surface = destructive ? AlertDialog : Dialog

  return (
    <Surface
      open={open}
      aria-labelledby={titleId}
      aria-describedby={description ? descriptionId : undefined}
      onOpenChange={onOpenChange}
    >
      <DialogForm failureMessage={failureMessage} submit={submit} onSuccess={onSuccess}>
        {state => (
          <>
            <DialogHeader>
              <DialogTitle id={titleId}>{title}</DialogTitle>
              {description ? <p id={descriptionId}>{description}</p> : null}
            </DialogHeader>
            <DialogBody>
              <ErrorSummary id={`${id}-errors`} heading={summaryHeading} errors={state.errors} />
              {children(state)}
            </DialogBody>
            <DialogFooter>
              <DialogClose variant="outline">{cancelLabel}</DialogClose>
              <Button type="submit" variant={destructive ? 'destructive' : 'default'} loading={state.pending}>
                {submitLabel}
              </Button>
            </DialogFooter>
          </>
        )}
      </DialogForm>
    </Surface>
  )
}
