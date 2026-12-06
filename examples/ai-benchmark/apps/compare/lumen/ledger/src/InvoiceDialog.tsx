import { useState, type FormEvent } from 'react'
import {
  Button,
  Dialog,
  DialogBody,
  DialogClose,
  DialogFooter,
  DialogForm,
  DialogHeader,
  DialogTitle,
  Field,
  FieldError,
  Input,
  Label,
  NumberField,
  Select,
  useDialog
} from '@santi020k/lumen-react'
import type { Client, InvoiceStatus } from './data'
import { isInvoiceStatus, statusOptions } from './lib/format'

export interface InvoiceInput {
  clientId: string
  amount: number
  dueDate: string
  status: InvoiceStatus
}

interface Draft {
  clientId: string
  amount: string
  dueDate: string
  status: InvoiceStatus
}

type DraftErrors = Partial<Record<'clientId' | 'amount' | 'dueDate', string>>

const fieldIds = {
  amount: 'invoice-amount',
  clientId: 'invoice-client',
  dueDate: 'invoice-due-date',
  status: 'invoice-status'
} as const

const fieldOrder: (keyof DraftErrors)[] = ['clientId', 'amount', 'dueDate']

const emptyDraft: Draft = { amount: '', clientId: '', dueDate: '', status: 'draft' }

const validate = (draft: Draft, clients: Client[]): DraftErrors => {
  const errors: DraftErrors = {}
  const amount = draft.amount.trim()

  if (!draft.clientId) errors.clientId = 'Choose a client.'
  else if (!clients.some(client => client.id === draft.clientId)) errors.clientId = 'Choose a client from the list.'

  if (!amount) errors.amount = 'Enter an amount greater than 0.'
  else if (!Number.isFinite(Number(amount))) errors.amount = 'Amount must be a number.'
  else if (Number(amount) <= 0) errors.amount = 'Amount must be greater than 0.'

  if (!draft.dueDate) errors.dueDate = 'Choose a due date.'
  else if (Number.isNaN(new Date(draft.dueDate).getTime())) errors.dueDate = 'Enter a valid date.'

  return errors
}

/**
 * Focuses the control behind a label id. The enhanced Select keeps a hidden native select,
 * so fall back to the first focusable control inside the same field.
 */
const focusControl = (id: string): void => {
  const element = document.getElementById(id)

  element?.focus()

  if (element && document.activeElement === element) return

  const field = document.querySelector(`label[for="${id}"]`)?.parentElement
  const fallback = field?.querySelector('button, input:not([type="hidden"]), textarea')

  if (fallback instanceof HTMLElement) fallback.focus()
}

interface InvoiceFormProps {
  clients: Client[]
  onSave: (input: InvoiceInput) => void
}

function InvoiceForm({ clients, onSave }: InvoiceFormProps) {
  const [draft, setDraft] = useState<Draft>(emptyDraft)
  const [touched, setTouched] = useState<Partial<Record<keyof DraftErrors, boolean>>>({})
  const [submitted, setSubmitted] = useState(false)
  const errors = validate(draft, clients)

  const visibleError = (key: keyof DraftErrors): string | undefined =>
    submitted || touched[key] ? errors[key] : undefined

  const update = <K extends keyof Draft>(key: K, value: Draft[K]): void => {
    setDraft(current => ({ ...current, [key]: value }))
  }

  const touch = (key: keyof DraftErrors) => (): void => {
    setTouched(current => ({ ...current, [key]: true }))
  }

  const handleSubmit = (event: FormEvent<HTMLFormElement>): void => {
    // The app owns validation and saving; DialogForm keeps its dialog layout.
    event.preventDefault()

    setSubmitted(true)

    const firstInvalid = fieldOrder.find(key => errors[key])

    if (firstInvalid) {
      focusControl(fieldIds[firstInvalid])

      return
    }

    onSave({
      amount: Math.round(Number(draft.amount.trim()) * 100) / 100,
      clientId: draft.clientId,
      dueDate: draft.dueDate,
      status: draft.status
    })
  }

  const clientError = visibleError('clientId')
  const amountError = visibleError('amount')
  const dueDateError = visibleError('dueDate')
  const errorCount = submitted ? Object.keys(errors).length : 0

  return (
    <DialogForm aria-labelledby="invoice-dialog-title" noValidate onSubmit={handleSubmit}>
      <DialogHeader>
        <DialogTitle id="invoice-dialog-title">New invoice</DialogTitle>
        <p className="lg-dialog-lede">Bill a client. Fields marked required must be filled in.</p>
      </DialogHeader>
      <DialogBody>
        <div className="lg-form-grid">
          <p aria-live="polite" className="lg-form-status" role="status">
            {errorCount > 0 ? `${errorCount} ${errorCount === 1 ? 'field needs' : 'fields need'} attention.` : ''}
          </p>

          <Field className="lg-span-2" invalid={Boolean(clientError)}>
            <Label htmlFor={fieldIds.clientId}>Client (required)</Label>
            <Select
              aria-describedby={clientError ? `${fieldIds.clientId}-error` : undefined}
              aria-invalid={clientError ? true : undefined}
              id={fieldIds.clientId}
              name="clientId"
              options={clients.map(client => ({ label: client.name, value: client.id }))}
              placeholder="Choose a client"
              required
              value={draft.clientId}
              onBlur={touch('clientId')}
              onValueChange={value => {
                update('clientId', value)

                setTouched(current => ({ ...current, clientId: true }))
              }}
            />
            <FieldError id={`${fieldIds.clientId}-error`} message={clientError} />
          </Field>

          <Field invalid={Boolean(amountError)}>
            <Label htmlFor={fieldIds.amount}>Amount in USD (required)</Label>
            <NumberField
              aria-describedby={amountError ? `${fieldIds.amount}-error` : undefined}
              aria-invalid={amountError ? true : undefined}
              autoFocus
              id={fieldIds.amount}
              inputMode="decimal"
              min={0}
              name="amount"
              required
              step={0.01}
              value={draft.amount}
              onBlur={touch('amount')}
              onChange={event => update('amount', event.target.value)}
            />
            <FieldError id={`${fieldIds.amount}-error`} message={amountError} />
          </Field>

          <Field invalid={Boolean(dueDateError)}>
            <Label htmlFor={fieldIds.dueDate}>Due date (required)</Label>
            <Input
              aria-describedby={dueDateError ? `${fieldIds.dueDate}-error` : undefined}
              aria-invalid={dueDateError ? true : undefined}
              id={fieldIds.dueDate}
              name="dueDate"
              required
              type="date"
              value={draft.dueDate}
              onBlur={touch('dueDate')}
              onChange={event => update('dueDate', event.target.value)}
            />
            <FieldError id={`${fieldIds.dueDate}-error`} message={dueDateError} />
          </Field>

          <Field className="lg-span-2">
            <Label htmlFor={fieldIds.status}>Status</Label>
            <Select
              id={fieldIds.status}
              name="status"
              options={statusOptions}
              value={draft.status}
              onValueChange={value => {
                if (isInvoiceStatus(value)) update('status', value)
              }}
            />
          </Field>
        </div>
      </DialogBody>
      <DialogFooter>
        <DialogClose variant="outline">Cancel</DialogClose>
        <Button type="submit">Create invoice</Button>
      </DialogFooter>
    </DialogForm>
  )
}

interface InvoiceDialogProps {
  clients: Client[]
  formKey: number
  open: boolean
  onOpenChange: (open: boolean) => void
  onSave: (input: InvoiceInput) => void
}

export function InvoiceDialog({ clients, formKey, open, onOpenChange, onSave }: InvoiceDialogProps) {
  const dialog = useDialog({ onOpenChange, open })

  return (
    <Dialog {...dialog.dialogProps} aria-labelledby="invoice-dialog-title" layout="responsive">
      {open && <InvoiceForm clients={clients} key={formKey} onSave={onSave} />}
    </Dialog>
  )
}
