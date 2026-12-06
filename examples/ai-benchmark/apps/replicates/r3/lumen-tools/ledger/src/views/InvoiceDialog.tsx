import { useState, type FormEvent } from 'react'
import {
  Button,
  DatePicker,
  Dialog,
  DialogBody,
  DialogClose,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  Field,
  FieldError,
  Label,
  NumberField,
  Select
} from '@santi020k/lumen-react'
import { clients, type InvoiceStatus } from '../data'
import { isStatus, statusOptions } from '../lib'

export interface InvoiceInput {
  clientId: string
  amount: number
  dueDate: string
  status: InvoiceStatus
}

interface Errors {
  clientId?: string
  amount?: string
  dueDate?: string
}

const clientChoices = [
  { value: '', label: 'Choose a client' },
  ...clients.map(c => ({ value: c.id, label: c.name }))
]

function InvoiceForm({ onSubmit }: { onSubmit: (v: InvoiceInput) => void }) {
  const [clientId, setClientId] = useState('')
  const [amount, setAmount] = useState('')
  const [dueDate, setDueDate] = useState('')
  const [status, setStatus] = useState<InvoiceStatus>('draft')
  const [errors, setErrors] = useState<Errors>({})

  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    const next: Errors = {}
    const amountNumber = Number(amount)
    if (!clientId) next.clientId = 'Choose a client.'
    if (amount.trim() === '' || !Number.isFinite(amountNumber) || amountNumber <= 0) {
      next.amount = 'Enter an amount greater than 0.'
    }
    if (!dueDate) next.dueDate = 'Choose a due date.'
    setErrors(next)
    if (next.clientId) return document.getElementById('invoice-client')?.focus()
    if (next.amount) return document.getElementById('invoice-amount')?.focus()
    if (next.dueDate) return document.querySelector<HTMLElement>('#invoice-due-field button')?.focus()
    onSubmit({ clientId, amount: amountNumber, dueDate, status })
  }

  return (
    <DialogBody>
      <form id="invoice-form" className="form-stack" onSubmit={submit} noValidate>
        <Field invalid={Boolean(errors.clientId)}>
          <Label htmlFor="invoice-client">Client</Label>
          <Select
            id="invoice-client"
            name="client"
            options={clientChoices}
            value={clientId}
            onValueChange={setClientId}
            aria-required="true"
            aria-invalid={Boolean(errors.clientId)}
            aria-describedby={errors.clientId ? 'invoice-client-error' : undefined}
          />
          {errors.clientId && <FieldError id="invoice-client-error" message={errors.clientId} />}
        </Field>

        <Field invalid={Boolean(errors.amount)}>
          <Label htmlFor="invoice-amount">Amount (USD)</Label>
          <NumberField
            id="invoice-amount"
            name="amount"
            min="0"
            step="0.01"
            value={amount}
            required
            aria-required="true"
            aria-invalid={Boolean(errors.amount)}
            aria-describedby={errors.amount ? 'invoice-amount-error' : undefined}
            onChange={e => setAmount(e.target.value)}
          />
          {errors.amount && <FieldError id="invoice-amount-error" message={errors.amount} />}
        </Field>

        <Field invalid={Boolean(errors.dueDate)} id="invoice-due-field">
          <Label htmlFor="invoice-due">Due date</Label>
          <DatePicker
            id="invoice-due"
            name="dueDate"
            value={dueDate}
            onValueChange={setDueDate}
            aria-required="true"
            aria-invalid={Boolean(errors.dueDate)}
            aria-describedby={errors.dueDate ? 'invoice-due-error' : undefined}
          />
          {errors.dueDate && <FieldError id="invoice-due-error" message={errors.dueDate} />}
        </Field>

        <Field>
          <Label htmlFor="invoice-status">Status</Label>
          <Select
            id="invoice-status"
            name="status"
            options={statusOptions}
            value={status}
            onValueChange={v => {
              if (isStatus(v)) setStatus(v)
            }}
          />
        </Field>
      </form>
    </DialogBody>
  )
}

interface InvoiceDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  onSubmit: (v: InvoiceInput) => void
}

export function InvoiceDialog({ open, onOpenChange, onSubmit }: InvoiceDialogProps) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange} aria-labelledby="invoice-dialog-title">
      <DialogHeader>
        <DialogTitle id="invoice-dialog-title">New invoice</DialogTitle>
      </DialogHeader>
      {open && <InvoiceForm onSubmit={onSubmit} />}
      <DialogFooter>
        <DialogClose variant="outline">Cancel</DialogClose>
        <Button type="submit" form="invoice-form">Create invoice</Button>
      </DialogFooter>
    </Dialog>
  )
}
