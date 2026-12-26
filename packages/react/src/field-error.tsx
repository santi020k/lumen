import { composeClassName } from '@santi020k/lumen-core/tokens'
import type { ComponentPropsWithRef, ReactNode } from 'react'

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
