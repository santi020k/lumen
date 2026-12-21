'use client'

import {
  isLumenDialogDismissLocked,
  lumenDialogFormFailureMessage,
  readLumenFormValidationErrors,
  resolveLumenFormErrorFocusTarget,
  setLumenDialogDismissLock
} from '@santi020k/lumen-core/dialog-form'
import { type LumenFormErrorInput, type LumenFormErrors, normalizeLumenFormErrors } from '@santi020k/lumen-core/forms'
import { composeClassName } from '@santi020k/lumen-core/tokens'
import {
  type ComponentPropsWithoutRef,
  type ComponentPropsWithRef,
  createContext,
  type Dispatch,
  type ReactNode,
  type SetStateAction,
  type SubmitEvent,
  use,
  useEffect,
  useId,
  useLayoutEffect,
  useRef,
  useState
} from 'react'
import { type DialogOptions, useDialog } from './dialog-controller.js'
import { Button, type ButtonProps } from './editorial-controls.js'
import {
  composeHandlers,
  composeRefs,
  glassSurfaceClass,
  resolveSurface,
  type SurfaceProps
} from './primitive-surface.js'

export type DialogProps = Omit<ComponentPropsWithoutRef<'dialog'>, 'open'> &
  SurfaceProps &
  Omit<DialogOptions, 'id'> & {
    layout?: 'centered' | 'fullscreen' | 'responsive'
  }

const DialogCloseContext = createContext<(() => void) | null>(null)
const DialogDescriptions = createContext<Dispatch<SetStateAction<string[]>> | null>(null)

// Whether the enclosing DialogForm is waiting on its request; DialogClose disables itself meanwhile.
const DialogFormPendingContext = createContext(false)

export type DialogHeaderProps = ComponentPropsWithRef<'header'>

export const DialogHeader = ({ className, ...props }: DialogHeaderProps) => (
  <header {...props} className={composeClassName('ui-dialog-header', className)} data-slot="dialog-header" />
)

export type DialogTitleProps = ComponentPropsWithRef<'h2'> & { as?: 'h2' | 'h3' | 'h4' }

export const DialogTitle = ({ as: Tag = 'h2', className, ...props }: DialogTitleProps) => (
  <Tag {...props} className={composeClassName('ui-dialog-title', className)} data-slot="dialog-title" />
)

export type DialogDescriptionProps = ComponentPropsWithRef<'p'>

/** Register with the closest dialog, preserving descriptions supplied by its caller. */
export const DialogDescription = ({ id, ...props }: DialogDescriptionProps) => {
  const generatedId = useId()
  const descriptionId = id || generatedId
  const register = use(DialogDescriptions)
  useLayoutEffect(() => {
    if (!register) return
    register(ids => [...ids, descriptionId])
    return () => {
      register(ids => ids.filter(value => value !== descriptionId))
    }
  }, [descriptionId, register])
  return <p {...props} id={descriptionId} data-slot="dialog-description" />
}

export type DialogBodyProps = ComponentPropsWithRef<'div'>

export const DialogBody = ({ className, ...props }: DialogBodyProps) => (
  <div {...props} className={composeClassName('ui-dialog-body', className)} data-slot="dialog-body" />
)

export type DialogFooterProps = ComponentPropsWithRef<'footer'>

export const DialogFooter = ({ className, ...props }: DialogFooterProps) => (
  <footer {...props} className={composeClassName('ui-dialog-footer', className)} data-slot="dialog-footer" />
)

export type DialogCloseProps = ButtonProps

export const DialogClose = ({ className, disabled, onClick, ...props }: DialogCloseProps) => {
  const close = use(DialogCloseContext)
  const pending = use(DialogFormPendingContext)

  return (
    <Button
      {...props}
      className={composeClassName('ui-dialog-close', className)}
      data-slot="dialog-close"
      disabled={(disabled ?? false) || pending}
      onClick={event => {
        onClick?.(event)

        if (event.defaultPrevented) return

        const dialog = event.currentTarget.closest('dialog')

        if (isLumenDialogDismissLocked(dialog)) return

        if (close) close()
        else dialog?.close()
      }}
    />
  )
}

export interface DialogFormState {
  /** Client validation failures, returned errors, or the failure message. */
  errors: LumenFormErrors
  /** True while `submit` runs; the dialog can't be dismissed. */
  pending: boolean
}

export type DialogFormProps = Omit<ComponentPropsWithRef<'form'>, 'children'> & {
  children?: ReactNode | ((state: DialogFormState) => ReactNode)
  /** Shown as a form error when `submit` throws or rejects. Entered values stay in place. */
  failureMessage?: string | undefined
  /** Runs after a successful `submit`, once the dialog starts closing. */
  onSuccess?: (() => void) | undefined
  /**
   * Receives the submitted values. Resolve with field or form errors to keep the dialog open and
   * show them; resolve with nothing to close it. Without `submit`, a valid form submits natively.
   */
  submit?: ((values: FormData) => PromiseLike<LumenFormErrorInput>) | undefined
}

const emptyErrors: LumenFormErrors = { fields: [], form: [] }

const hasErrors = (errors: LumenFormErrors): boolean => errors.fields.length > 0 || errors.form.length > 0

const resolveStatus = (pending: boolean, errors: LumenFormErrors): 'error' | 'idle' | 'submitting' => {
  if (pending) return 'submitting'

  return hasErrors(errors) ? 'error' : 'idle'
}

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

/**
 * The form of a Dialog or AlertDialog. Place DialogHeader, DialogBody and DialogFooter inside it.
 * It validates the native controls, then runs `submit`. While that is pending the dialog refuses
 * Escape, outside presses and DialogClose. Returned errors and failures keep the dialog open with
 * every value, and focus moves to the first error's control or the ErrorSummary. Success closes
 * the dialog and calls `onSuccess`; closing clears the errors.
 */
export const DialogForm = ({
  'aria-busy': ariaBusy,
  children,
  className,
  failureMessage = lumenDialogFormFailureMessage,
  method = 'dialog',
  onSubmit,
  onSuccess,
  ref,
  submit,
  ...props
}: DialogFormProps) => {
  const close = use(DialogCloseContext)
  const formRef = useRef<HTMLFormElement | null>(null)
  const pendingRef = useRef(false)
  const [errors, setErrors] = useState<LumenFormErrors>(emptyErrors)
  const [pending, setPending] = useState(false)
  const [focusErrors, setFocusErrors] = useState(false)

  // Without script the browser validates and submits natively; once hydrated, the form validates.
  useLayoutEffect(() => {
    if (formRef.current) formRef.current.noValidate = true
  }, [])

  // Escape, DialogClose and success all close the native dialog, so the next opening starts clean.
  useEffect(() => {
    const form = formRef.current
    const dialog = form?.closest('dialog')

    if (!form || !dialog) return

    const reset = (): void => {
      if (pendingRef.current) return

      setErrors(emptyErrors)
    }

    dialog.addEventListener('close', reset)

    return () => {
      dialog.removeEventListener('close', reset)

      if (pendingRef.current) setLumenDialogDismissLock(dialog, false)
    }
  }, [])

  // Focus moves after React renders the summary and re-enables the actions.
  useLayoutEffect(() => {
    const form = formRef.current

    if (!form || !focusErrors) return

    resolveLumenFormErrorFocusTarget(form, errors)?.focus()

    setFocusErrors(false)
  }, [errors, focusErrors])

  const settle = async (values: FormData, dialog: HTMLDialogElement | null): Promise<void> => {
    let next: LumenFormErrors

    try {
      next = submit ? normalizeLumenFormErrors(await submit(values)) : emptyErrors
    } catch {
      next = { fields: [], form: [failureMessage] }
    } finally {
      pendingRef.current = false

      setLumenDialogDismissLock(dialog, false)

      setPending(false)
    }

    if (hasErrors(next)) {
      setErrors(next)

      setFocusErrors(true)

      return
    }

    setErrors(emptyErrors)

    if (close) close()
    else dialog?.close()

    onSuccess?.()
  }

  const handleSubmit = (event: SubmitEvent<HTMLFormElement>): void => {
    onSubmit?.(event)

    if (event.defaultPrevented) return

    if (pendingRef.current) {
      event.preventDefault()

      return
    }

    const form = event.currentTarget
    const submitter = getSubmitter(event.nativeEvent)

    if (!submitter?.hasAttribute('formnovalidate') && !form.checkValidity()) {
      event.preventDefault()

      setErrors(readLumenFormValidationErrors(form))

      setFocusErrors(true)

      return
    }

    setErrors(emptyErrors)

    // Without a request the form submits natively; `method="dialog"` closes the dialog.
    if (!submit) return

    event.preventDefault()

    // Capture values before pending UI disables any control.
    const values = readValues(form, submitter)
    const dialog = form.closest('dialog')

    pendingRef.current = true

    setLumenDialogDismissLock(dialog, true)

    setPending(true)

    settle(values, dialog).catch(reportError)
  }

  return (
    <DialogFormPendingContext value={pending}>
      <form
        {...props}
        aria-busy={ariaBusy ?? (pending ? true : undefined)}
        className={composeClassName('ui-form ui-dialog-form', className)}
        data-slot="dialog-form"
        data-status={resolveStatus(pending, errors)}
        data-ui-dialog-form
        // The Astro runtime and Elements skip this form; React owns its submit behavior.
        data-ui-owner="react"
        method={method}
        ref={composeRefs(formRef, ref)}
        onSubmit={handleSubmit}
      >
        {typeof children === 'function' ? children({ errors, pending }) : children}
      </form>
    </DialogFormPendingContext>
  )
}

export const Dialog = ({
  alert,
  children,
  className,
  defaultOpen,
  dismissOnEscape,
  dismissOnOutsidePress,
  glass = false,
  layout = 'centered',
  onCancel,
  onClick,
  onClose,
  onKeyDown,
  onOpenChange,
  onPointerDown,
  open,
  ...props
}: DialogProps) => {
  const dialog = useDialog({ alert, defaultOpen, dismissOnEscape, dismissOnOutsidePress, onOpenChange, open })
  const [descriptions, setDescriptions] = useState<string[]>([])
  const supplied = props['aria-describedby']
  const describedBy = descriptions.length
    ? [...new Set([...(supplied?.split(/\s+/u) ?? []), ...descriptions].filter(Boolean))].join(' ')
    : supplied

  return (
    <dialog
      {...dialog.dialogProps}
      {...props}
      aria-describedby={describedBy}
      className={composeClassName(
        'ui-dialog',
        alert && 'ui-alert-dialog',
        layout === 'fullscreen' && 'ui-dialog--fullscreen',
        layout === 'responsive' && 'ui-dialog--responsive',
        glassSurfaceClass('ui-dialog', glass),
        className
      )}
      data-layout={layout}
      data-surface={resolveSurface(glass)}
      onCancel={composeHandlers(onCancel, dialog.dialogProps.onCancel)}
      onPointerDown={composeHandlers(onPointerDown, dialog.dialogProps.onPointerDown)}
      onClick={composeHandlers(onClick, dialog.dialogProps.onClick)}
      onClose={composeHandlers(onClose, dialog.dialogProps.onClose)}
      onKeyDown={composeHandlers(onKeyDown, dialog.dialogProps.onKeyDown)}
    >
      <DialogCloseContext value={dialog.close}>
        <DialogDescriptions value={setDescriptions}>{children}</DialogDescriptions>
      </DialogCloseContext>
    </dialog>
  )
}
