import { useState, type FormEvent } from 'react'
import {
  Button,
  Dialog,
  DialogBody,
  DialogClose,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  Field,
  FieldError,
  Input,
  Label,
  NumberField,
  Select
} from '@santi020k/lumen-react'
import { clients, type InvoiceStatus } from './data'
import { isStatus, statusOptions } from './util'

export interface InvoiceInput {
  clientId: string
  amount: number
  dueDate: string
  status: InvoiceStatus
}

interface Props {
  open: boolean
  onOpenChange: (open: boolean) => void
  onSave: (input: InvoiceInput) => void
}

interface Errors {
  clientId?: string
  amount?: string
  dueDate?: string
}

const clientOptions = clients.map(c => ({ value: c.id, label: c.name }))

function InvoiceForm({ onSave }: Pick<Props, 'onSave'>) {
  const [clientId, setClientId] = useState('')
  const [amount, setAmount] = useState('')
  const [dueDate, setDueDate] = useState('')
  const [status, setStatus] = useState<InvoiceStatus>('draft')
  const [errors, setErrors] = useState<Errors>({})

  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    const next: Errors = {}
    const value = Number(amount)

    if (!clientId) next.clientId = 'Choose a client.'
    if (amount.trim() === '' || Number.isNaN(value) || value <= 0) next.amount = 'Enter an amount greater than 0.'
    if (!dueDate) next.dueDate = 'Choose a due date.'
    setErrors(next)

    if (Object.keys(next).length > 0) return

    onSave({ clientId, amount: value, dueDate, status })
  }

  return (
    <form id="invoice-form" noValidate onSubmit={submit} className="form-stack">
      <Field invalid={Boolean(errors.clientId)}>
        <Label htmlFor="if-client">Client</Label>
        <Select
          id="if-client"
          value={clientId}
          options={clientOptions}
          placeholder="Choose a client"
          required
          aria-invalid={Boolean(errors.clientId)}
          aria-describedby={errors.clientId ? 'if-client-error' : undefined}
          onChange={e => setClientId(e.currentTarget.value)}
        />
        {errors.clientId && <FieldError id="if-client-error" message={errors.clientId} />}
      </Field>
      <Field invalid={Boolean(errors.amount)}>
        <Label htmlFor="if-amount">Amount (USD)</Label>
        <NumberField
          id="if-amount"
          min="0"
          step="0.01"
          value={amount}
          required
          aria-invalid={Boolean(errors.amount)}
          aria-describedby={errors.amount ? 'if-amount-error' : undefined}
          onChange={e => setAmount(e.currentTarget.value)}
        />
        {errors.amount && <FieldError id="if-amount-error" message={errors.amount} />}
      </Field>
      <div className="form-row">
        <Field invalid={Boolean(errors.dueDate)}>
          <Label htmlFor="if-due">Due date</Label>
          <Input
            id="if-due"
            type="date"
            value={dueDate}
            required
            aria-invalid={Boolean(errors.dueDate)}
            aria-describedby={errors.dueDate ? 'if-due-error' : undefined}
            onChange={e => setDueDate(e.currentTarget.value)}
          />
          {errors.dueDate && <FieldError id="if-due-error" message={errors.dueDate} />}
        </Field>
        <Field>
          <Label htmlFor="if-status">Status</Label>
          <Select
            id="if-status"
            value={status}
            options={statusOptions}
            onChange={e => {
              const v = e.currentTarget.value

              if (isStatus(v)) setStatus(v)
            }}
          />
        </Field>
      </div>
    </form>
  )
}

export function InvoiceDialog({ open, onOpenChange, onSave }: Props) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange} aria-labelledby="invoice-dialog-title">
      <DialogHeader>
        <DialogTitle id="invoice-dialog-title">New invoice</DialogTitle>
      </DialogHeader>
      <DialogBody>{open && <InvoiceForm onSave={onSave} />}</DialogBody>
      <DialogFooter>
        <DialogClose variant="outline">Cancel</DialogClose>
        <Button type="submit" form="invoice-form">Create invoice</Button>
      </DialogFooter>
    </Dialog>
  )
}
