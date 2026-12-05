import { useState, type FormEvent, type ReactNode } from 'react'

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
import { Field, FieldDescription, FieldError, FieldGroup, FieldLabel } from '@/components/ui/field'
import { Input } from '@/components/ui/input'
import { Select, SelectContent, SelectGroup, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import type { Client, InvoiceStatus } from '@/data'
import { isInvoiceStatus, statusLabels, statusOrder } from '@/lib/format'

export interface InvoiceFormValues {
  clientId: string
  amount: number
  dueDate: string
  status: InvoiceStatus
}

interface InvoiceFormDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  clients: Client[]
  onSubmit: (values: InvoiceFormValues) => void
  /** Content of the trigger button; focus returns to that button when the dialog closes. */
  triggerContent: ReactNode
}

export function InvoiceFormDialog({ open, onOpenChange, clients, onSubmit, triggerContent }: InvoiceFormDialogProps) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogTrigger render={<Button />}>{triggerContent}</DialogTrigger>
      <DialogContent className="max-h-[calc(100dvh-2rem)] overflow-y-auto sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>New invoice</DialogTitle>
          <DialogDescription>Bill a client. Fields marked required must be filled in.</DialogDescription>
        </DialogHeader>
        {/* Mounted only while open, so every opening starts with a fresh form. */}
        <InvoiceForm clients={clients} onSubmit={onSubmit} />
      </DialogContent>
    </Dialog>
  )
}

type ErrorKey = 'clientId' | 'amount' | 'dueDate'
type Errors = Partial<Record<ErrorKey, string>>

interface FormState {
  clientId: string | null
  amount: string
  dueDate: string
  status: InvoiceStatus
}

const fieldOrder: ErrorKey[] = ['clientId', 'amount', 'dueDate']

function validate(state: FormState, clients: Client[]): Errors {
  const errors: Errors = {}
  if (!clients.some((c) => c.id === state.clientId)) errors.clientId = 'Choose a client.'
  const amount = Number(state.amount)
  if (state.amount.trim() === '') errors.amount = 'Enter an amount.'
  else if (!Number.isFinite(amount) || amount <= 0) errors.amount = 'Amount must be a number greater than 0.'
  if (state.dueDate === '') errors.dueDate = 'Choose a due date.'
  else if (Number.isNaN(new Date(`${state.dueDate}T00:00:00Z`).getTime())) errors.dueDate = 'Enter a valid date.'
  return errors
}

function InvoiceForm({ clients, onSubmit }: { clients: Client[]; onSubmit: (values: InvoiceFormValues) => void }) {
  const [state, setState] = useState<FormState>({ clientId: null, amount: '', dueDate: '', status: 'draft' })
  const [submitted, setSubmitted] = useState(false)
  const errors = submitted ? validate(state, clients) : {}

  const update = <K extends keyof FormState>(key: K, value: FormState[K]) =>
    setState((prev) => ({ ...prev, [key]: value }))

  const clientItems: Array<{ label: string; value: string | null }> = [
    { label: 'Select a client', value: null },
    ...clients.map((c) => ({ label: c.name, value: c.id }))
  ]
  const statusItems = statusOrder.map((s) => ({ label: statusLabels[s], value: s }))

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    setSubmitted(true)
    const nextErrors = validate(state, clients)
    const firstInvalid = fieldOrder.find((key) => nextErrors[key])
    if (firstInvalid) {
      document.getElementById(`invoice-${firstInvalid}`)?.focus()
      return
    }
    if (state.clientId === null) return
    onSubmit({
      clientId: state.clientId,
      amount: Math.round(Number(state.amount) * 100) / 100,
      dueDate: state.dueDate,
      status: state.status
    })
  }

  const describedBy = (key: ErrorKey, hintId?: string) => (errors[key] ? `invoice-${key}-error` : hintId)

  return (
    <form noValidate onSubmit={handleSubmit} className="flex flex-col gap-4">
      <FieldGroup className="gap-4">
        <Field data-invalid={errors.clientId ? true : undefined}>
          <FieldLabel htmlFor="invoice-clientId">Client (required)</FieldLabel>
          <Select
            items={clientItems}
            value={state.clientId}
            onValueChange={(value) => {
              if (typeof value === 'string' || value === null) update('clientId', value)
            }}
          >
            <SelectTrigger
              id="invoice-clientId"
              className="w-full"
              aria-invalid={errors.clientId ? true : undefined}
              aria-describedby={describedBy('clientId')}
              aria-required="true"
            >
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectGroup>
                {clientItems.map((item) => (
                  <SelectItem key={item.value ?? 'none'} value={item.value}>
                    {item.label}
                  </SelectItem>
                ))}
              </SelectGroup>
            </SelectContent>
          </Select>
          {errors.clientId && <FieldError id="invoice-clientId-error">{errors.clientId}</FieldError>}
        </Field>

        <div className="form-grid">
          <Field data-invalid={errors.amount ? true : undefined}>
            <FieldLabel htmlFor="invoice-amount">Amount in USD (required)</FieldLabel>
            <Input
              id="invoice-amount"
              type="number"
              inputMode="decimal"
              min={0.01}
              step={0.01}
              placeholder="0.00"
              value={state.amount}
              onChange={(e) => update('amount', e.target.value)}
              aria-invalid={errors.amount ? true : undefined}
              aria-describedby={describedBy('amount')}
              aria-required="true"
            />
            {errors.amount && <FieldError id="invoice-amount-error">{errors.amount}</FieldError>}
          </Field>

          <Field data-invalid={errors.dueDate ? true : undefined}>
            <FieldLabel htmlFor="invoice-dueDate">Due date (required)</FieldLabel>
            <Input
              id="invoice-dueDate"
              type="date"
              value={state.dueDate}
              onChange={(e) => update('dueDate', e.target.value)}
              aria-invalid={errors.dueDate ? true : undefined}
              aria-describedby={describedBy('dueDate')}
              aria-required="true"
            />
            {errors.dueDate && <FieldError id="invoice-dueDate-error">{errors.dueDate}</FieldError>}
          </Field>
        </div>

        <Field>
          <FieldLabel htmlFor="invoice-status">Status</FieldLabel>
          <Select
            items={statusItems}
            value={state.status}
            onValueChange={(value) => {
              if (isInvoiceStatus(value)) update('status', value)
            }}
          >
            <SelectTrigger id="invoice-status" className="w-full" aria-describedby="invoice-status-hint">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectGroup>
                {statusItems.map((item) => (
                  <SelectItem key={item.value} value={item.value}>
                    {item.label}
                  </SelectItem>
                ))}
              </SelectGroup>
            </SelectContent>
          </Select>
          <FieldDescription id="invoice-status-hint">New invoices start as drafts.</FieldDescription>
        </Field>
      </FieldGroup>

      <DialogFooter>
        <DialogClose render={<Button variant="outline" type="button" />}>Cancel</DialogClose>
        <Button type="submit">Create invoice</Button>
      </DialogFooter>
    </form>
  )
}
