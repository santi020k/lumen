import { useState, type FormEvent } from 'react'
import { PlusIcon } from 'lucide-react'

import type { Client, InvoiceStatus } from '@/data'
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger
} from '@/components/ui/dialog'
import { Field, FieldError, FieldGroup, FieldLabel } from '@/components/ui/field'
import { Input } from '@/components/ui/input'
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectTrigger,
  SelectValue
} from '@/components/ui/select'
import { isInvoiceStatus, statusLabels, statusOrder } from '@/lib/format'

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

const statusItems = statusOrder.map(s => ({ value: s, label: statusLabels[s] }))

function InvoiceForm({ clients, onSubmit }: { clients: Client[]; onSubmit: (input: InvoiceInput) => void }) {
  const [clientId, setClientId] = useState('')
  const [amount, setAmount] = useState('')
  const [dueDate, setDueDate] = useState('')
  const [status, setStatus] = useState<InvoiceStatus>('draft')
  const [errors, setErrors] = useState<Errors>({})

  const clientItems = clients.map(c => ({ value: c.id, label: c.name }))

  function validate(): Errors {
    const next: Errors = {}
    if (!clientId) next.clientId = 'Choose a client.'
    const value = Number(amount)
    if (amount.trim() === '' || Number.isNaN(value)) next.amount = 'Enter an amount.'
    else if (value <= 0) next.amount = 'Amount must be greater than 0.'
    if (!dueDate) next.dueDate = 'Due date is required.'
    return next
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const form = event.currentTarget
    const next = validate()
    setErrors(next)
    if (Object.keys(next).length > 0) {
      requestAnimationFrame(() => {
        form.querySelector<HTMLElement>('[aria-invalid="true"]')?.focus()
      })
      return
    }
    onSubmit({ clientId, amount: Number(amount), dueDate, status })
  }

  return (
    <form onSubmit={handleSubmit} noValidate className="flex flex-col gap-4">
      <FieldGroup>
        <Field data-invalid={errors.clientId ? true : undefined}>
          <FieldLabel htmlFor="invoice-client">Client</FieldLabel>
          <Select
            items={clientItems}
            value={clientId || null}
            onValueChange={value => setClientId(typeof value === 'string' ? value : '')}
          >
            <SelectTrigger
              id="invoice-client"
              className="w-full"
              aria-invalid={errors.clientId ? true : undefined}
              aria-describedby={errors.clientId ? 'invoice-client-error' : undefined}
            >
              <SelectValue placeholder="Choose a client" />
            </SelectTrigger>
            <SelectContent>
              <SelectGroup>
                {clientItems.map(item => (
                  <SelectItem key={item.value} value={item.value}>
                    {item.label}
                  </SelectItem>
                ))}
              </SelectGroup>
            </SelectContent>
          </Select>
          {errors.clientId && <FieldError id="invoice-client-error">{errors.clientId}</FieldError>}
        </Field>

        <Field data-invalid={errors.amount ? true : undefined}>
          <FieldLabel htmlFor="invoice-amount">Amount (USD)</FieldLabel>
          <Input
            id="invoice-amount"
            type="number"
            inputMode="decimal"
            min={0}
            step="any"
            value={amount}
            onChange={e => setAmount(e.target.value)}
            aria-invalid={errors.amount ? true : undefined}
            aria-describedby={errors.amount ? 'invoice-amount-error' : undefined}
            required
          />
          {errors.amount && <FieldError id="invoice-amount-error">{errors.amount}</FieldError>}
        </Field>

        <Field data-invalid={errors.dueDate ? true : undefined}>
          <FieldLabel htmlFor="invoice-due">Due date</FieldLabel>
          <Input
            id="invoice-due"
            type="date"
            value={dueDate}
            onChange={e => setDueDate(e.target.value)}
            aria-invalid={errors.dueDate ? true : undefined}
            aria-describedby={errors.dueDate ? 'invoice-due-error' : undefined}
            required
          />
          {errors.dueDate && <FieldError id="invoice-due-error">{errors.dueDate}</FieldError>}
        </Field>

        <Field>
          <FieldLabel htmlFor="invoice-status">Status</FieldLabel>
          <Select
            items={statusItems}
            value={status}
            onValueChange={value => {
              if (isInvoiceStatus(value)) setStatus(value)
            }}
          >
            <SelectTrigger id="invoice-status" className="w-full">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectGroup>
                {statusItems.map(item => (
                  <SelectItem key={item.value} value={item.value}>
                    {item.label}
                  </SelectItem>
                ))}
              </SelectGroup>
            </SelectContent>
          </Select>
        </Field>
      </FieldGroup>

      <DialogFooter>
        <DialogClose render={<Button type="button" variant="outline" />}>Cancel</DialogClose>
        <Button type="submit">Create invoice</Button>
      </DialogFooter>
    </form>
  )
}

export function InvoiceDialog({ clients, onSubmit }: { clients: Client[]; onSubmit: (input: InvoiceInput) => void }) {
  const [open, setOpen] = useState(false)

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger render={<Button />}>
        <PlusIcon data-icon="inline-start" />
        New invoice
      </DialogTrigger>
      <DialogContent className="max-h-[calc(100svh-2rem)] overflow-y-auto sm:max-w-md">
        <DialogHeader>
          <DialogTitle>New invoice</DialogTitle>
          <DialogDescription>Bill a client for work delivered.</DialogDescription>
        </DialogHeader>
        <InvoiceForm
          clients={clients}
          onSubmit={input => {
            onSubmit(input)
            setOpen(false)
          }}
        />
      </DialogContent>
    </Dialog>
  )
}
