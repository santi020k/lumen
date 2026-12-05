import { useState, type FormEvent } from 'react'
import { PlusIcon } from 'lucide-react'
import { clients, type Invoice, type InvoiceStatus } from '@/data'
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger
} from '@/components/ui/dialog'
import { Field, FieldError, FieldGroup, FieldLabel } from '@/components/ui/field'
import { Input } from '@/components/ui/input'
import { Select, SelectContent, SelectGroup, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { isStatus, statusLabels } from '@/lib/format'

const clientOptions = clients.map((c) => ({ value: c.id, label: c.name }))
const statusOptions = (Object.keys(statusLabels) as InvoiceStatus[]).map((value) => ({ value, label: statusLabels[value] }))

interface FormErrors {
  clientId?: string
  amount?: string
  dueDate?: string
}

interface InvoiceDialogProps {
  nextNumber: string
  onSave: (invoice: Invoice) => void
}

export function InvoiceDialog({ nextNumber, onSave }: InvoiceDialogProps) {
  const [open, setOpen] = useState(false)

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger render={<Button />}>
        <PlusIcon data-icon="inline-start" />
        New invoice
      </DialogTrigger>
      <DialogContent className="max-h-[calc(100svh-2rem)] overflow-y-auto sm:max-w-md">
        <InvoiceForm
          nextNumber={nextNumber}
          onCancel={() => setOpen(false)}
          onSave={(invoice) => {
            onSave(invoice)
            setOpen(false)
          }}
        />
      </DialogContent>
    </Dialog>
  )
}

function InvoiceForm({
  nextNumber,
  onCancel,
  onSave
}: {
  nextNumber: string
  onCancel: () => void
  onSave: (invoice: Invoice) => void
}) {
  const [clientId, setClientId] = useState<string | null>(null)
  const [amount, setAmount] = useState('')
  const [dueDate, setDueDate] = useState('')
  const [status, setStatus] = useState<InvoiceStatus>('draft')
  const [errors, setErrors] = useState<FormErrors>({})

  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    const next: FormErrors = {}
    const amountValue = Number(amount)
    if (!clientId) next.clientId = 'Choose a client.'
    if (amount.trim() === '' || Number.isNaN(amountValue)) next.amount = 'Enter an amount as a number.'
    else if (amountValue <= 0) next.amount = 'Amount must be greater than 0.'
    if (!dueDate) next.dueDate = 'Due date is required.'
    setErrors(next)

    const firstInvalid = (['clientId', 'amount', 'dueDate'] as const).find((key) => next[key])
    if (firstInvalid || !clientId) {
      if (firstInvalid) document.getElementById(`invoice-${firstInvalid}`)?.focus()
      return
    }

    onSave({
      id: `i${Date.now()}`,
      number: nextNumber,
      clientId,
      amount: amountValue,
      issuedOn: new Date().toISOString().slice(0, 10),
      dueDate,
      status
    })
  }

  return (
    <form onSubmit={submit} noValidate className="grid gap-4">
      <DialogHeader>
        <DialogTitle>New invoice</DialogTitle>
        <DialogDescription>Create invoice {nextNumber}. Required fields are marked with *.</DialogDescription>
      </DialogHeader>

      <FieldGroup className="gap-4">
        <Field data-invalid={errors.clientId ? true : undefined}>
          <FieldLabel htmlFor="invoice-clientId">Client *</FieldLabel>
          <Select items={clientOptions} value={clientId} onValueChange={setClientId}>
            <SelectTrigger
              id="invoice-clientId"
              className="w-full"
              aria-invalid={errors.clientId ? true : undefined}
              aria-describedby={errors.clientId ? 'invoice-clientId-error' : undefined}
            >
              <SelectValue placeholder="Choose a client" />
            </SelectTrigger>
            <SelectContent>
              <SelectGroup>
                {clientOptions.map((o) => (
                  <SelectItem key={o.value} value={o.value}>
                    {o.label}
                  </SelectItem>
                ))}
              </SelectGroup>
            </SelectContent>
          </Select>
          <FieldError id="invoice-clientId-error">{errors.clientId}</FieldError>
        </Field>

        <Field data-invalid={errors.amount ? true : undefined}>
          <FieldLabel htmlFor="invoice-amount">Amount (USD) *</FieldLabel>
          <Input
            id="invoice-amount"
            type="number"
            min={0}
            step="any"
            inputMode="decimal"
            value={amount}
            onChange={(e) => setAmount(e.target.value)}
            aria-invalid={errors.amount ? true : undefined}
            aria-describedby={errors.amount ? 'invoice-amount-error' : undefined}
          />
          <FieldError id="invoice-amount-error">{errors.amount}</FieldError>
        </Field>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <Field data-invalid={errors.dueDate ? true : undefined}>
            <FieldLabel htmlFor="invoice-dueDate">Due date *</FieldLabel>
            <Input
              id="invoice-dueDate"
              type="date"
              value={dueDate}
              onChange={(e) => setDueDate(e.target.value)}
              aria-invalid={errors.dueDate ? true : undefined}
              aria-describedby={errors.dueDate ? 'invoice-dueDate-error' : undefined}
            />
            <FieldError id="invoice-dueDate-error">{errors.dueDate}</FieldError>
          </Field>

          <Field>
            <FieldLabel htmlFor="invoice-status">Status</FieldLabel>
            <Select
              items={statusOptions}
              value={status}
              onValueChange={(value) => {
                if (isStatus(value)) setStatus(value)
              }}
            >
              <SelectTrigger id="invoice-status" className="w-full">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectGroup>
                  {statusOptions.map((o) => (
                    <SelectItem key={o.value} value={o.value}>
                      {o.label}
                    </SelectItem>
                  ))}
                </SelectGroup>
              </SelectContent>
            </Select>
          </Field>
        </div>
      </FieldGroup>

      <DialogFooter>
        <Button type="button" variant="outline" onClick={onCancel}>
          Cancel
        </Button>
        <Button type="submit">Create invoice</Button>
      </DialogFooter>
    </form>
  )
}
