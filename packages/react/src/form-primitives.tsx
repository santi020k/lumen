import { type LumenFieldSpan, resolveLumenFieldSpan } from '@santi020k/lumen-core/form-appearance'
import { composeClassName } from '@santi020k/lumen-core/tokens'
import type { ComponentPropsWithoutRef, ComponentPropsWithRef, ReactNode } from 'react'

import { glassClass, type LumenGlassProp } from './primitive-surface.js'

export type CheckboxProps = Omit<ComponentPropsWithRef<'input'>, 'type'>
export const Checkbox = ({ className, ref, ...props }: CheckboxProps) => (
  <input className={composeClassName('ui-checkbox', className)} ref={ref} type="checkbox" {...props} />
)

export interface FieldProps extends ComponentPropsWithoutRef<'div'> {
  controlId?: string
  describedBy?: string
  glass?: LumenGlassProp
  invalid?: boolean
  /** Share of the row inside a FieldGroup. Defaults to `full`. */
  span?: LumenFieldSpan
}
export const Field = ({
  'aria-describedby': ariaDescribedby,
  className,
  controlId,
  describedBy,
  glass = false,
  invalid = false,
  span,
  ...props
}: FieldProps) => {
  const fieldDescribedBy = [ariaDescribedby, describedBy].filter(Boolean).join(' ') || undefined

  return (
    <div
      aria-describedby={ariaDescribedby}
      className={composeClassName('ui-field', glassClass('ui-field', glass), className)}
      data-invalid={invalid ? 'true' : undefined}
      data-ui-field
      data-ui-field-control={controlId}
      data-ui-field-describedby={fieldDescribedBy}
      data-ui-field-span={resolveLumenFieldSpan(span)}
      {...props}
    />
  )
}

export interface FieldErrorProps extends ComponentPropsWithRef<'p'> {
  message?: ReactNode
}

export const FieldError = ({ children, className, hidden, message, ...props }: FieldErrorProps) => {
  const content = message ?? children

  return (
    <p
      className={composeClassName('ui-field-error', className)}
      data-ui-field-error
      hidden={hidden ?? !content}
      {...props}
    >
      {content}
    </p>
  )
}
