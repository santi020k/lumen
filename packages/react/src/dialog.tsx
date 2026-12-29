'use client'

import type { LumenValidationMessages } from '@santi020k/lumen-core'
import {
  isLumenDialogDismissLocked,
  lumenDialogFormFailureMessage,
  resolveLumenFormErrorFocusTarget,
  setLumenDialogDismissLock
} from '@santi020k/lumen-core/dialog-form'
import { type LumenFormAppearance, resolveLumenFormAppearance } from '@santi020k/lumen-core/form-appearance'
import { getLumenValidationMessageAttributes, type LumenFormValidator } from '@santi020k/lumen-core/form-controller'
import type { LumenFormErrors } from '@santi020k/lumen-core/forms'
import { composeClassName } from '@santi020k/lumen-core/tokens'
import {
  type ComponentPropsWithoutRef,
  type ComponentPropsWithRef,
  createContext,
  type Dispatch,
  type ReactNode,
  type SetStateAction,
  use,
  useEffect,
  useId,
  useLayoutEffect,
  useState
} from 'react'
import { type DialogOptions, useDialog } from './dialog-controller.js'
import { Button, type ButtonProps } from './editorial-controls.js'
import { FormContext } from './form-context.js'
import {
  composeHandlers,
  composeRefs,
  glassSurfaceClass,
  resolveSurface,
  type SurfaceProps
} from './primitive-surface.js'
import { type FormSubmit, useManagedForm } from './use-managed-form.js'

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

export type DialogFormProps = Omit<ComponentPropsWithRef<'form'>, 'children'> &
  LumenFormAppearance & {
    children?: ReactNode | ((state: DialogFormState) => ReactNode)
    /** Shown as a form error when `submit` throws or rejects. Entered values stay in place. */
    failureMessage?: string | undefined
    /**
     * The text for native constraints, such as `resolveLumenValidationMessages('es')`. Without it the
     * browser's text shows, in the browser's language. A control's own `data-error-*` attribute wins.
     */
    messages?: Partial<LumenValidationMessages> | undefined
    /** Runs after a successful `submit`, once the dialog starts closing. */
    onSuccess?: (() => void) | undefined
    /**
     * Receives the submitted values. Resolve with field or form errors to keep the dialog open and
     * show them; resolve with nothing to close it. Without `submit`, a valid form submits natively.
     */
    submit?: FormSubmit | undefined
    /**
     * Checks the values as a whole, such as an end date against its start date, or a schema through
     * `createLumenSchemaValidator`. Its errors show with the native ones and leave once any edit fixes
     * them. It runs on every edit and answers synchronously; return errors that need a request from
     * `submit`.
     */
    validate?: LumenFormValidator | undefined
  }

const focusFirstError = (form: HTMLFormElement, errors: LumenFormErrors): void => {
  resolveLumenFormErrorFocusTarget(form, errors)?.focus()
}

const lockDialog = (form: HTMLFormElement, pending: boolean): void => {
  setLumenDialogDismissLock(form.closest('dialog'), pending)
}

/**
 * The form of a Dialog or AlertDialog. Place DialogHeader, DialogBody and DialogFooter inside it.
 * It validates the native controls, then runs `submit`. While that is pending the dialog refuses
 * Escape, outside presses and DialogClose. Returned errors and failures keep the dialog open with
 * every value, and focus moves to the first error's control or the ErrorSummary. Each error leaves
 * once its value is fixed. Success closes the dialog and calls `onSuccess`; closing clears the errors.
 */
export const DialogForm = ({
  'aria-busy': ariaBusy,
  children,
  className,
  density,
  failureMessage = lumenDialogFormFailureMessage,
  fieldVariant,
  labelPlacement,
  preset,
  messages,
  method = 'dialog',
  onSubmit,
  onSuccess,
  ref,
  submit,
  validate,
  ...props
}: DialogFormProps) => {
  const close = use(DialogCloseContext)

  const { clear, context, formRef, handleSubmit, pendingRef } = useManagedForm({
    failureMessage,
    focusErrors: focusFirstError,
    onPendingChange: lockDialog,
    onSuccess: form => {
      if (close) close()
      else form.closest('dialog')?.close()

      onSuccess?.()
    },
    submit,
    validate,
    validateOnBlur: false
  })

  const { errors, pending, status } = context

  // Escape, DialogClose and success all close the native dialog, so the next opening starts clean.
  useEffect(() => {
    const form = formRef.current
    const dialog = form?.closest('dialog')

    if (!form || !dialog) return

    const reset = (): void => {
      if (!pendingRef.current) clear()
    }

    dialog.addEventListener('close', reset)

    return () => {
      dialog.removeEventListener('close', reset)

      if (pendingRef.current) setLumenDialogDismissLock(dialog, false)
    }
  }, [clear, formRef, pendingRef])

  return (
    <DialogFormPendingContext value={pending}>
      <FormContext value={context}>
        <form
          {...resolveLumenFormAppearance({ density, fieldVariant, labelPlacement, preset })}
          {...getLumenValidationMessageAttributes(messages)}
          {...props}
          aria-busy={ariaBusy ?? (pending ? true : undefined)}
          className={composeClassName('ui-form ui-dialog-form', className)}
          data-slot="dialog-form"
          data-status={status === 'success' ? 'idle' : status}
          data-ui-dialog-form
          // The Astro runtime and Elements skip this form; React owns its submit behavior.
          data-ui-owner="react"
          method={method}
          ref={composeRefs(formRef, ref)}
          onSubmit={event => {
            onSubmit?.(event)

            handleSubmit(event)
          }}
        >
          {typeof children === 'function' ? children({ errors, pending }) : children}
        </form>
      </FormContext>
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
