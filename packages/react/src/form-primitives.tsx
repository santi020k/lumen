import { type LumenFieldSpan, resolveLumenFieldSpan } from '@santi020k/lumen-core/form-appearance'
import { composeClassName } from '@santi020k/lumen-core/tokens'
import type { ComponentPropsWithoutRef, ComponentPropsWithRef, ReactNode } from 'react'

import { type FieldChildren, LabelledField } from './labelled-field.js'
import { glassClass, type LumenGlassProp } from './primitive-surface.js'

export type CheckboxProps = Omit<ComponentPropsWithRef<'input'>, 'type'>
export const Checkbox = ({ className, ref, ...props }: CheckboxProps) => (
  <input className={composeClassName('ui-checkbox', className)} ref={ref} type="checkbox" {...props} />
)

export interface FieldProps extends Omit<ComponentPropsWithoutRef<'div'>, 'children'> {
  /**
   * With `label`: the control, which receives the wiring, or a function that gets it as
   * `{ id, name, required, 'aria-describedby', 'aria-invalid' }`.
   */
  children?: FieldChildren
  controlId?: string
  describedBy?: string
  /** With `label`: the message for this field. Defaults to the enclosing Form's error for its name. */
  error?: ReactNode
  glass?: LumenGlassProp
  /** With `label`: help text under the control. It stays visible beside an error. */
  hint?: ReactNode
  invalid?: boolean
  /** Label text. Field then renders the label, hint and error, and wires them to the control. */
  label?: ReactNode
  /** With `label`: the submitted name. Defaults to the control's own `name`. */
  name?: string
  /** With `label`: marks the label and makes the control required. Defaults to the control's own `required`. */
  required?: boolean
  /** Share of the row inside a FieldGroup. Defaults to `full`. */
  span?: LumenFieldSpan
}
export const Field = ({
  'aria-describedby': ariaDescribedby,
  children,
  className,
  controlId,
  describedBy,
  error,
  glass = false,
  hint,
  invalid = false,
  label,
  name,
  required,
  span,
  ...props
}: FieldProps) => {
  const shell = {
    'aria-describedby': ariaDescribedby,
    className: composeClassName('ui-field', glassClass('ui-field', glass), className),
    'data-invalid': invalid ? 'true' : undefined,
    'data-ui-field': true,
    'data-ui-field-control': controlId,
    'data-ui-field-describedby': [ariaDescribedby, describedBy].filter(Boolean).join(' ') || undefined,
    'data-ui-field-span': resolveLumenFieldSpan(span)
  }

  if (label !== undefined && label !== null) {
    return (
      <LabelledField
        {...shell}
        controlId={controlId}
        describedBy={describedBy}
        error={error}
        hint={hint}
        invalid={invalid}
        label={label}
        name={name}
        required={required}
        {...props}
      >
        {children}
      </LabelledField>
    )
  }

  return (
    <div {...shell} {...props}>
      {typeof children === 'function' ? null : children}
    </div>
  )
}

export { FieldError, type FieldErrorProps } from './field-error.js'
