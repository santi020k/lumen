'use client'

import {
  focusLumenFormErrors,
  type LumenFormValidator,
  lumenFormFailureMessage
} from '@santi020k/lumen-core/form-controller'
import {
  handleLumenFormReset,
  type LumenFormErrorInput,
  type LumenFormErrors,
  type LumenFormStatus,
  normalizeLumenFormErrors
} from '@santi020k/lumen-core/forms'
import { composeClassName } from '@santi020k/lumen-core/tokens'
import { type ComponentPropsWithRef, type ReactNode, useState } from 'react'

import { FormContext, type FormState } from './form-context.js'
import { composeRefs } from './primitive-surface.js'
import { type FormSubmit, useManagedForm } from './use-managed-form.js'

export interface ManagedFormProps extends Omit<ComponentPropsWithRef<'form'>, 'children'> {
  children?: ReactNode | ((state: FormState) => ReactNode)
  errors?: LumenFormErrorInput
  failureMessage?: string | undefined
  onSuccess?: ((form: HTMLFormElement) => void) | undefined
  status?: LumenFormStatus | undefined
  submit?: FormSubmit | undefined
  validate?: LumenFormValidator | undefined
}

const focusFormErrors = (form: HTMLFormElement, errors: LumenFormErrors): void => {
  focusLumenFormErrors(form, errors)
}

/** The Form that validates its controls and owns their errors, for `submit`, `validate` and `errors`. */
export const ManagedForm = ({
  'aria-busy': ariaBusy,
  children,
  className,
  errors: input,
  failureMessage = lumenFormFailureMessage,
  onReset,
  onSubmit,
  onSuccess,
  ref,
  status,
  submit,
  validate,
  ...props
}: ManagedFormProps) => {
  const received = normalizeLumenFormErrors(input)
  const content = JSON.stringify(received)
  const [attempt, setAttempt] = useState(0)
  const [applied, setApplied] = useState({ attempt, content, input })

  const form = useManagedForm({
    failureMessage,
    focusErrors: focusFormErrors,
    initialErrors: received,
    onSuccess: element => {
      onSuccess?.(element)
    },
    submit,
    validate,
    validateOnBlur: true
  })

  // Errors from the page replace the current ones when they change, or when an attempt returns the
  // same ones again. An object literal that only got a new identity leaves cleared errors cleared.
  if (input !== applied.input) {
    setApplied({ attempt, content, input })

    if (content !== applied.content || attempt !== applied.attempt) form.receive(received, attempt !== applied.attempt)
  }

  const { errors, pending, status: currentStatus } = form.context
  const shownStatus = status ?? currentStatus

  return (
    <FormContext value={form.context}>
      <form
        {...props}
        aria-busy={ariaBusy ?? (shownStatus === 'submitting' ? true : undefined)}
        className={composeClassName('ui-form', className)}
        data-status={shownStatus}
        ref={composeRefs(form.formRef, ref)}
        onReset={event => {
          onReset?.(event)

          // React resets a form after its action, together with the errors that action returned.
          if (event.target !== event.currentTarget || input) return

          handleLumenFormReset(event.currentTarget, event.nativeEvent, form.clear)
        }}
        onSubmit={event => {
          onSubmit?.(event)

          form.handleSubmit(event)

          if (!event.defaultPrevented) setAttempt(current => current + 1)
        }}
      >
        {typeof children === 'function' ? children({ errors, pending, status: shownStatus }) : children}
      </form>
    </FormContext>
  )
}
