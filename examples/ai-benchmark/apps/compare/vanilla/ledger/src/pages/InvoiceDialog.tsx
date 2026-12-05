import { useId, useRef, useState, type FormEvent, type RefObject } from 'react'
import { Dialog } from '../components/Dialog'
import { Icon } from '../components/Icon'
import type { Client, InvoiceStatus } from '../data'
import { isInvoiceStatus, isValidISODate, STATUS_LABELS, STATUS_ORDER } from '../lib/format'
import type { InvoiceInput } from '../types'

interface FormValues {
  clientId: string
  amount: string
  dueDate: string
  status: InvoiceStatus
}

type ValidatedField = 'clientId' | 'amount' | 'dueDate'
type FormErrors = Partial<Record<ValidatedField, string>>

const FIELD_ORDER: ValidatedField[] = ['clientId', 'amount', 'dueDate']
const MAX_AMOUNT = 10_000_000

function validate(values: FormValues, clients: Client[]): FormErrors {
  const errors: FormErrors = {}

  if (values.clientId === '') errors.clientId = 'Choose a client.'
  else if (!clients.some((client) => client.id === values.clientId)) errors.clientId = 'Choose a client from the list.'

  const amountText = values.amount.trim()
  const amount = Number(amountText)
  if (amountText === '') errors.amount = 'Enter an amount.'
  else if (!/^-?(\d+\.?\d*|\.\d+)$/.test(amountText) || !Number.isFinite(amount))
    errors.amount = 'Enter a number, like 1250.00.'
  else if (amount <= 0) errors.amount = 'Amount must be greater than 0.'
  else if (amount > MAX_AMOUNT) errors.amount = 'Amount must be $10,000,000 or less.'
  else if (!/^\d*(\.\d{0,2})?$/.test(amountText)) errors.amount = 'Use at most 2 decimal places.'

  if (values.dueDate === '') errors.dueDate = 'Choose a due date.'
  else if (!isValidISODate(values.dueDate)) errors.dueDate = 'Enter a valid date.'

  return errors
}

interface InvoiceDialogProps {
  clients: Client[]
  onSubmit: (input: InvoiceInput) => void
  onClose: () => void
  returnFocusRef?: RefObject<HTMLElement | null>
}

export function InvoiceDialog({ clients, onSubmit, onClose, returnFocusRef }: InvoiceDialogProps) {
  const [values, setValues] = useState<FormValues>({ clientId: '', amount: '', dueDate: '', status: 'draft' })
  const [touched, setTouched] = useState<Partial<Record<ValidatedField, boolean>>>({})
  const [submitted, setSubmitted] = useState(false)
  const id = useId()

  const clientRef = useRef<HTMLSelectElement>(null)
  const amountRef = useRef<HTMLInputElement>(null)
  const dueDateRef = useRef<HTMLInputElement>(null)
  const fieldRefs: Record<ValidatedField, RefObject<HTMLElement | null>> = {
    clientId: clientRef,
    amount: amountRef,
    dueDate: dueDateRef
  }

  const errors = validate(values, clients)
  const visibleError = (field: ValidatedField): string | undefined =>
    submitted || touched[field] ? errors[field] : undefined

  const update = <K extends keyof FormValues>(key: K, value: FormValues[K]) => {
    setValues((current) => ({ ...current, [key]: value }))
  }

  const markTouched = (field: ValidatedField) => {
    setTouched((current) => ({ ...current, [field]: true }))
  }

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    setSubmitted(true)
    const firstInvalid = FIELD_ORDER.find((field) => errors[field])
    if (firstInvalid) {
      fieldRefs[firstInvalid].current?.focus()
      return
    }
    onSubmit({
      clientId: values.clientId,
      amount: Math.round(Number(values.amount.trim()) * 100) / 100,
      dueDate: values.dueDate,
      status: values.status
    })
  }

  const fieldId = (name: string) => `${id}-${name}`
  const errorId = (name: string) => `${id}-${name}-error`
  const describedBy = (field: ValidatedField, hintId?: string) =>
    [hintId, visibleError(field) ? errorId(field) : undefined].filter(Boolean).join(' ') || undefined

  const renderError = (field: ValidatedField) => {
    const message = visibleError(field)
    if (!message) return null
    return (
      <p id={errorId(field)} className="field__error">
        <Icon name="alert" size={14} />
        {message}
      </p>
    )
  }

  return (
    <Dialog
      title="New invoice"
      description="Bill one of your clients. New invoices start as drafts."
      onClose={onClose}
      returnFocusRef={returnFocusRef}
    >
      <form className="dialog__form" noValidate onSubmit={handleSubmit}>
        <div className="dialog__body">
          <p className="field__hint">
            Fields marked with <span aria-hidden="true">*</span>
            <span className="sr-only">an asterisk</span> are required.
          </p>

          <div className="field">
            <label className="field__label" htmlFor={fieldId('client')}>
              Client<span className="field__required" aria-hidden="true">*</span>
            </label>
            <span className="select-wrap">
              <select
                ref={clientRef}
                id={fieldId('client')}
                className="select"
                required
                value={values.clientId}
                aria-invalid={visibleError('clientId') ? true : undefined}
                aria-describedby={describedBy('clientId')}
                onChange={(event) => update('clientId', event.target.value)}
                onBlur={() => markTouched('clientId')}
              >
                <option value="">Select a client</option>
                {clients.map((client) => (
                  <option key={client.id} value={client.id}>
                    {client.name}
                  </option>
                ))}
              </select>
              <Icon name="chevron-down" size={16} />
            </span>
            {renderError('clientId')}
          </div>

          <div className="form-grid">
            <div className="field">
              <label className="field__label" htmlFor={fieldId('amount')}>
                Amount (USD)<span className="field__required" aria-hidden="true">*</span>
              </label>
              <input
                ref={amountRef}
                id={fieldId('amount')}
                className="input"
                type="number"
                inputMode="decimal"
                min={0.01}
                step={0.01}
                required
                placeholder="0.00"
                value={values.amount}
                aria-invalid={visibleError('amount') ? true : undefined}
                aria-describedby={describedBy('amount', fieldId('amount-hint'))}
                onChange={(event) => update('amount', event.target.value)}
                onBlur={() => markTouched('amount')}
              />
              <p id={fieldId('amount-hint')} className="field__hint">
                Greater than 0.
              </p>
              {renderError('amount')}
            </div>

            <div className="field">
              <label className="field__label" htmlFor={fieldId('dueDate')}>
                Due date<span className="field__required" aria-hidden="true">*</span>
              </label>
              <input
                ref={dueDateRef}
                id={fieldId('dueDate')}
                className="input"
                type="date"
                required
                value={values.dueDate}
                aria-invalid={visibleError('dueDate') ? true : undefined}
                aria-describedby={describedBy('dueDate')}
                onChange={(event) => update('dueDate', event.target.value)}
                onBlur={() => markTouched('dueDate')}
              />
              {renderError('dueDate')}
            </div>
          </div>

          <div className="field">
            <label className="field__label" htmlFor={fieldId('status')}>
              Status
            </label>
            <span className="select-wrap">
              <select
                id={fieldId('status')}
                className="select"
                value={values.status}
                onChange={(event) => {
                  const next = event.target.value
                  if (isInvoiceStatus(next)) update('status', next)
                }}
              >
                {STATUS_ORDER.map((status) => (
                  <option key={status} value={status}>
                    {STATUS_LABELS[status]}
                  </option>
                ))}
              </select>
              <Icon name="chevron-down" size={16} />
            </span>
          </div>
        </div>

        <div className="dialog__footer">
          <button type="button" className="btn btn--secondary" onClick={onClose}>
            Cancel
          </button>
          <button type="submit" className="btn btn--primary">
            Create invoice
          </button>
        </div>
      </form>
    </Dialog>
  )
}
