import { useRef, useState, type FormEvent, type RefObject } from 'react'

import { clients, type InvoiceStatus } from '@/data'
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle
} from '@/components/ui/dialog'
import { Field, FieldError, FieldGroup, FieldLabel } from '@/components/ui/field'
import { Input } from '@/components/ui/input'
import { Select, SelectContent, SelectGroup, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { isStatus, statusLabels, statusOrder } from '@/lib/format'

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

const clientItems = clients.map(c => ({ value: c.id, label: c.name }))
const statusItems = statusOrder.map(s => ({ value: s, label: statusLabels[s] }))

function InvoiceForm({ onSubmit }: { onSubmit: (values: InvoiceValues) => void }) {
  const [clientId, setClientId] = useState<string | null>(null)
  const [amount, setAmount] = useState('')
  const [dueDate, setDueDate] = useState('')
  const [status, setStatus] = useState<InvoiceStatus>('draft')
  const [errors, setErrors] = useState<Errors>({})
  const clientRef = useRef<HTMLButtonElement>(null)
  const amountRef = useRef<HTMLInputElement>(null)
  const dueRef = useRef<HTMLInputElement>(null)

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const next: Errors = {}
    const amountValue = Number(amount)

    if (!clientId) next.clientId = 'Choose a client.'
    if (amount.trim() === '' || !Number.isFinite(amountValue) || amountValue <= 0) {
      next.amount = 'Enter an amount greater than 0.'
    }
    if (!dueDate) next.dueDate = 'Choose a due date.'

    setErrors(next)
    if (next.clientId) return clientRef.current?.focus()
    if (next.amount) return amountRef.current?.focus()
    if (next.dueDate) return dueRef.current?.focus()
    if (!clientId) return

    onSubmit({ clientId, amount: amountValue, dueDate, status })
  }

  return (
    <form onSubmit={handleSubmit} noValidate className="flex flex-col gap-4">
      <FieldGroup>
        <Field data-invalid={errors.clientId ? true : undefined}>
          <FieldLabel htmlFor="invoice-client">Client</FieldLabel>
          <Select items={clientItems} value={clientId} onValueChange={v => setClientId(v)}>
            <SelectTrigger
              id="invoice-client"
              ref={clientRef}
              className="w-full"
              aria-required="true"
              aria-invalid={errors.clientId ? true : undefined}
              aria-describedby={errors.clientId ? 'invoice-client-error' : undefined}
            >
              <SelectValue placeholder="Select a client" />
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

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <Field data-invalid={errors.amount ? true : undefined}>
            <FieldLabel htmlFor="invoice-amount">Amount (USD)</FieldLabel>
            <Input
              id="invoice-amount"
              ref={amountRef}
              type="number"
              inputMode="decimal"
              min={0}
              step="any"
              value={amount}
              onChange={e => setAmount(e.target.value)}
              required
              aria-required="true"
              aria-invalid={errors.amount ? true : undefined}
              aria-describedby={errors.amount ? 'invoice-amount-error' : undefined}
            />
            {errors.amount && <FieldError id="invoice-amount-error">{errors.amount}</FieldError>}
          </Field>

          <Field data-invalid={errors.dueDate ? true : undefined}>
            <FieldLabel htmlFor="invoice-due">Due date</FieldLabel>
            <Input
              id="invoice-due"
              ref={dueRef}
              type="date"
              value={dueDate}
              onChange={e => setDueDate(e.target.value)}
              required
              aria-required="true"
              aria-invalid={errors.dueDate ? true : undefined}
              aria-describedby={errors.dueDate ? 'invoice-due-error' : undefined}
            />
            {errors.dueDate && <FieldError id="invoice-due-error">{errors.dueDate}</FieldError>}
          </Field>
        </div>

        <Field>
          <FieldLabel htmlFor="invoice-status">Status</FieldLabel>
          <Select
            items={statusItems}
            value={status}
            onValueChange={v => {
              if (isStatus(v)) setStatus(v)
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
        <DialogClose render={<Button variant="outline" type="button" />}>Cancel</DialogClose>
        <Button type="submit">Create invoice</Button>
      </DialogFooter>
    </form>
  )
}

export function InvoiceFormDialog({
  open,
  onOpenChange,
  onSubmit,
  returnFocusTo
}: {
  open: boolean
  onOpenChange: (open: boolean) => void
  onSubmit: (values: InvoiceValues) => void
  returnFocusTo: RefObject<HTMLElement | null>
}) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent finalFocus={returnFocusTo} className="max-h-[calc(100dvh-2rem)] overflow-y-auto sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>New invoice</DialogTitle>
          <DialogDescription>Create an invoice for a client. All fields are required.</DialogDescription>
        </DialogHeader>
        <InvoiceForm onSubmit={onSubmit} />
      </DialogContent>
    </Dialog>
  )
}
