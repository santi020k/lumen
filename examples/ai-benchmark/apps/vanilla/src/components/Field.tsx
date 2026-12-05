import type { ReactNode, SelectHTMLAttributes } from 'react'
import { AlertCircleIcon, ChevronDownIcon } from './icons'

interface FieldProps {
  id: string
  label: string
  required?: boolean
  hint?: string
  error?: string
  optional?: boolean
  children: ReactNode
}

export function hintId(id: string) {
  return `${id}-hint`
}

export function errorId(id: string) {
  return `${id}-error`
}

/** Returns the aria-describedby value for a control rendered inside <Field>. */
export function describedBy(id: string, { hint, error }: { hint?: string; error?: string }) {
  const ids = [hint ? hintId(id) : null, error ? errorId(id) : null].filter(Boolean)
  return ids.length > 0 ? ids.join(' ') : undefined
}

export function Field({ id, label, required, optional, hint, error, children }: FieldProps) {
  return (
    <div className={`field${error ? ' field--invalid' : ''}`}>
      <label htmlFor={id} className="field-label">
        {label}
        {required ? (
          <span className="field-required" aria-hidden="true">
            {' '}
            *
          </span>
        ) : null}
        {optional ? <span className="field-optional"> (optional)</span> : null}
      </label>
      {children}
      {hint ? (
        <p id={hintId(id)} className="field-hint">
          {hint}
        </p>
      ) : null}
      {error ? (
        <p id={errorId(id)} className="field-error">
          <AlertCircleIcon width={16} height={16} />
          <span>{error}</span>
        </p>
      ) : null}
    </div>
  )
}

export function Select({ className, ...props }: SelectHTMLAttributes<HTMLSelectElement>) {
  return (
    <div className={`select-wrap${className ? ` ${className}` : ''}`}>
      <select className="control select" {...props} />
      <ChevronDownIcon className="select-icon" width={16} height={16} />
    </div>
  )
}
