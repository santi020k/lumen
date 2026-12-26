'use client'

import type { LumenFieldControl } from '@santi020k/lumen-core/forms'
import {
  type ComponentPropsWithoutRef,
  cloneElement,
  Fragment,
  isValidElement,
  type ReactElement,
  type ReactNode,
  use,
  useId
} from 'react'

import { FieldError } from './field-error.js'
import { FormContext } from './form-context.js'
import { Label } from './label.js'

export type FieldChildren = ReactNode | ((control: LumenFieldControl) => ReactNode)

export interface LabelledFieldProps extends Omit<ComponentPropsWithoutRef<'div'>, 'children'> {
  children?: FieldChildren
  controlId?: string | undefined
  describedBy?: string | undefined
  error?: ReactNode
  hint?: ReactNode
  invalid: boolean
  label: ReactNode
  name?: string | undefined
  required?: boolean | undefined
}

type ControlProps = Partial<Record<'aria-describedby' | 'id' | 'name', string>> & { required?: boolean }

const nativeControls = new Set(['input', 'select', 'textarea'])

/** A single control, as opposed to text, a list, or markup that holds the control somewhere inside. */
const isControlElement = (children: FieldChildren): children is ReactElement<ControlProps> =>
  isValidElement(children) &&
  (typeof children.type === 'string' ? nativeControls.has(children.type) : children.type !== Fragment)

const renderControl = (children: FieldChildren, control: LumenFieldControl): ReactNode => {
  if (typeof children === 'function') return children(control)

  if (!isControlElement(children)) return children

  const describedBy = [children.props['aria-describedby'], control['aria-describedby']].filter(Boolean).join(' ')

  // The control's own props win; only its descriptions add up.
  return cloneElement(children, { ...control, ...children.props, 'aria-describedby': describedBy })
}

/**
 * The Field that owns its label, hint and error. It wires them to a single control child, or passes
 * the attributes to a function child, and shows the enclosing Form's error for its name.
 */
export const LabelledField = ({
  children,
  controlId,
  describedBy,
  error,
  hint,
  invalid,
  label,
  name,
  required,
  ...shell
}: LabelledFieldProps) => {
  const generatedId = useId()
  const form = use(FormContext)
  const own: ControlProps = isControlElement(children) ? children.props : {}
  const id = controlId ?? own.id ?? generatedId
  const fieldName = name ?? own.name
  const isRequired = required ?? own.required ?? false
  const message = error ?? form?.errors.fields.find(item => item.name === fieldName)?.message
  const isInvalid = invalid || Boolean(message)
  const hintId = hint ? `${id}-hint` : undefined
  const errorId = `${id}-error`

  const control: LumenFieldControl = {
    'aria-describedby': [describedBy, hintId, errorId].filter(Boolean).join(' '),
    ...(isInvalid ? { 'aria-invalid': 'true' } : {}),
    id,
    ...(fieldName ? { name: fieldName } : {}),
    ...(isRequired ? { required: true } : {})
  }

  return (
    <div {...shell} data-invalid={isInvalid ? 'true' : undefined} data-ui-field-control={id}>
      <Label htmlFor={id}>
        {label}
        {isRequired && (
          <span aria-hidden="true" className="ui-field__required">
            *
          </span>
        )}
      </Label>
      {renderControl(children, control)}
      {hint && (
        <p className="ui-field__hint" data-ui-field-hint id={hintId}>
          {hint}
        </p>
      )}
      <FieldError id={errorId} message={message} />
    </div>
  )
}
