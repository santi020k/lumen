'use client'

import { type ChangeEvent, useId } from 'react'

/**
 * A controlled field from any form library. Map TanStack Form's `field` or React Hook Form's
 * `useController` result onto these names; Lumen doesn't depend on either.
 */
export interface LumenFieldOptions<Value> {
  /** Ids of other elements that describe the control, such as a hint. */
  describedBy?: string | undefined
  /** The message to show. A non-empty message also marks the field invalid. */
  error?: string | undefined
  /** The control's id. Defaults to a generated one. */
  id?: string | undefined
  /** Marks the field invalid without a message. */
  invalid?: boolean | undefined
  name: string
  /** Called without arguments when the control loses focus. */
  onBlur?: (() => void) | undefined
  onValueChange: (value: Value) => void
  value: Value
}

interface LumenFieldAriaProps {
  'aria-describedby'?: string
  'aria-invalid'?: 'true'
}

/** Spread onto a value-based control such as Select or Combobox. */
export interface LumenFieldControlProps<Value> extends LumenFieldAriaProps {
  id: string
  name: string
  onBlur: () => void
  onValueChange: (value: Value) => void
  value: Value
}

/** Spread onto Input or Textarea. */
export interface LumenFieldInputProps extends LumenFieldAriaProps {
  id: string
  name: string
  onBlur: () => void
  onChange: (event: ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => void
  value: string
}

interface LumenFieldLabelProps {
  htmlFor: string
  id: string
}

/** Spread onto FieldError, which stays hidden while the message is empty. */
interface LumenFieldErrorProps {
  id: string
  message: string | undefined
}

export interface LumenFieldController<Value> {
  controlProps: LumenFieldControlProps<Value>
  /** The error message, or `undefined` when there is none. */
  error: string | undefined
  errorId: string
  errorProps: LumenFieldErrorProps
  id: string
  invalid: boolean
  labelId: string
  labelProps: LumenFieldLabelProps
}

/**
 * Turns a controlled field into props for a Lumen control, its Label and its FieldError. Use
 * `controlProps` on value-based controls, or use `useLumenTextField` for text input.
 */
export const useLumenField = <Value = string>({
  describedBy,
  error,
  id: requestedId,
  invalid: requestedInvalid = false,
  name,
  onBlur,
  onValueChange,
  value
}: LumenFieldOptions<Value>): LumenFieldController<Value> => {
  const generatedId = useId()
  const id = requestedId ?? generatedId
  const labelId = `${id}-label`
  const errorId = `${id}-error`
  const message = error === '' ? undefined : error
  const invalid = requestedInvalid || message !== undefined
  const describedByIds = [describedBy, message === undefined ? undefined : errorId].filter(Boolean).join(' ')

  const aria: LumenFieldAriaProps = {
    ...(describedByIds ? { 'aria-describedby': describedByIds } : {}),
    ...(invalid ? { 'aria-invalid': 'true' } : {})
  }

  return {
    controlProps: {
      ...aria,
      id,
      name,
      onBlur: () => {
        onBlur?.()
      },
      onValueChange,
      value
    },
    error: message,
    errorId,
    errorProps: { id: errorId, message },
    id,
    invalid,
    labelId,
    labelProps: { htmlFor: id, id: labelId }
  }
}

/** Adds native change handling for Input and Textarea without changing the controlled value. */
export const useLumenTextField = (
  options: LumenFieldOptions<string>
): LumenFieldController<string> & { inputProps: LumenFieldInputProps } => {
  const field = useLumenField(options)
  const { onValueChange, ...props } = field.controlProps
  const inputProps: LumenFieldInputProps = {
    ...props,
    onChange: event => {
      onValueChange(event.currentTarget.value)
    }
  }

  return { ...field, inputProps }
}
