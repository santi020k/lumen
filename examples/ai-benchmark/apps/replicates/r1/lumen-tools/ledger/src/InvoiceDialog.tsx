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
import { isStatus, statusOptions } from './format'

export interface InvoiceValues {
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

const clientOptions = clients.map(c => ({ value: c.id, label: c.name }))

function InvoiceForm({ onSubmit }: { onSubmit: (values: InvoiceValues) => void }) {
  const [clientId, setClientId] = useState('')
  const [amount, setAmount] = useState('')
  const [dueDate, setDueDate] = useState('')
  const [status, setStatus] = useState<InvoiceStatus>('draft')
  const [errors, setErrors] = useState<Errors>({})
  const [submitted, setSubmitted] = useState(false)

  function validate(): Errors {
    const e: Errors = {}
    if (!clientId) e.clientId = 'Choose a client.'
    const n = Number(amount)
    if (amount.trim() === '' || Number.isNaN(n) || n <= 0) e.amount = 'Enter an amount greater than 0.'
    if (!dueDate) e.dueDate = 'Choose a due date.'
    return e
  }

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const e = validate()
    setErrors(e)
    setSubmitted(true)
    const ids = { clientId: 'inv-client', amount: 'inv-amount', dueDate: 'inv-due' }
    const first = (['clientId', 'amount', 'dueDate'] as const).find(k => e[k])
    if (first) {
      document.getElementById(ids[first])?.focus()
      return
    }
    onSubmit({ clientId, amount: Number(amount), dueDate, status })
  }

  function live<T>(set: (v: T) => void, key: keyof Errors) {
    return (v: T) => {
      set(v)
      if (submitted) setErrors(prev => ({ ...prev, [key]: undefined }))
    }
  }

  const setClientV = live(setClientId, 'clientId')
  const setAmountV = live(setAmount, 'amount')
  const setDueV = live(setDueDate, 'dueDate')

  return (
    <form noValidate onSubmit={submit}>
      <DialogBody>
        <div className="form-grid">
          <Field invalid={Boolean(errors.clientId)}>
            <Label htmlFor="inv-client">Client</Label>
            <Select
              id="inv-client"
              value={clientId}
              options={clientOptions}
              placeholder="Choose a client"
              required
              aria-invalid={Boolean(errors.clientId)}
              aria-describedby={errors.clientId ? 'inv-client-err' : undefined}
              onChange={e => setClientV(e.target.value)}
            />
            {errors.clientId && <FieldError id="inv-client-err" message={errors.clientId} />}
          </Field>
          <div className="form-row">
            <Field invalid={Boolean(errors.amount)}>
              <Label htmlFor="inv-amount">Amount (USD)</Label>
              <NumberField
                id="inv-amount"
                min="0"
                step="any"
                value={amount}
                required
                aria-invalid={Boolean(errors.amount)}
                aria-describedby={errors.amount ? 'inv-amount-err' : undefined}
                onChange={e => setAmountV(e.target.value)}
              />
              {errors.amount && <FieldError id="inv-amount-err" message={errors.amount} />}
            </Field>
            <Field invalid={Boolean(errors.dueDate)}>
              <Label htmlFor="inv-due">Due date</Label>
              <Input
                id="inv-due"
                type="date"
                value={dueDate}
                required
                aria-invalid={Boolean(errors.dueDate)}
                aria-describedby={errors.dueDate ? 'inv-due-err' : undefined}
                onChange={e => setDueV(e.target.value)}
              />
              {errors.dueDate && <FieldError id="inv-due-err" message={errors.dueDate} />}
            </Field>
          </div>
          <Field>
            <Label htmlFor="inv-status">Status</Label>
            <Select
              id="inv-status"
              value={status}
              options={statusOptions}
              onChange={e => {
                if (isStatus(e.target.value)) setStatus(e.target.value)
              }}
            />
          </Field>
        </div>
      </DialogBody>
      <DialogFooter>
        <DialogClose variant="outline">Cancel</DialogClose>
        <Button type="submit">Create invoice</Button>
      </DialogFooter>
    </form>
  )
}

export function InvoiceDialog({
  open,
  formKey,
  onOpenChange,
  onSubmit
}: {
  open: boolean
  formKey: number
  onOpenChange: (open: boolean) => void
  onSubmit: (values: InvoiceValues) => void
}) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange} aria-labelledby="invoice-dialog-title">
      <DialogHeader>
        <DialogTitle id="invoice-dialog-title">New invoice</DialogTitle>
      </DialogHeader>
      <InvoiceForm key={formKey} onSubmit={onSubmit} />
    </Dialog>
  )
}
