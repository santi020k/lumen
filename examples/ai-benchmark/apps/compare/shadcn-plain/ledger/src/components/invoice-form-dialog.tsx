import { useId, useState, type FormEvent, type RefObject } from 'react'
import type { Client, InvoiceStatus } from '@/data'
import { parseIsoDate } from '@/lib/format'
import { isInvoiceStatus, statusOptions } from '@/lib/invoice-meta'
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
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'

export interface InvoiceFormValues {
  clientId: string
  amount: number
  dueDate: string
  status: InvoiceStatus
}

type FieldName = 'clientId' | 'amount' | 'dueDate'
type FormErrors = Partial<Record<FieldName, string>>

interface Draft {
  clientId: string | null
  amount: string
  dueDate: string
  status: InvoiceStatus
}

const emptyDraft: Draft = { clientId: null, amount: '', dueDate: '', status: 'draft' }

function validate(draft: Draft, clients: readonly Client[]): FormErrors {
  const errors: FormErrors = {}
  if (!draft.clientId || !clients.some((c) => c.id === draft.clientId)) errors.clientId = 'Choose a client.'
  const amount = draft.amount.trim()
  if (!amount) errors.amount = 'Enter an amount.'
  else if (!Number.isFinite(Number(amount))) errors.amount = 'Amount must be a number.'
  else if (Number(amount) <= 0) errors.amount = 'Amount must be greater than 0.'
  if (!draft.dueDate) errors.dueDate = 'Choose a due date.'
  else if (!parseIsoDate(draft.dueDate)) errors.dueDate = 'Enter a valid date.'
  return errors
}

const fieldOrder: FieldName[] = ['clientId', 'amount', 'dueDate']

interface InvoiceFormDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  clients: readonly Client[]
  onSubmit: (values: InvoiceFormValues) => void
  returnFocusRef: RefObject<HTMLElement | null>
  /** Changes each time the dialog opens so the form starts empty. */
  formKey: number
}

export function InvoiceFormDialog({
  open,
  onOpenChange,
  clients,
  onSubmit,
  returnFocusRef,
  formKey
}: InvoiceFormDialogProps) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent finalFocus={returnFocusRef} className="max-h-[calc(100dvh-2rem)] overflow-y-auto sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>New invoice</DialogTitle>
          <DialogDescription>Bill a client for completed work. Fields marked with * are required.</DialogDescription>
        </DialogHeader>
        <InvoiceForm key={formKey} clients={clients} onSubmit={onSubmit} />
      </DialogContent>
    </Dialog>
  )
}

interface InvoiceFormProps {
  clients: readonly Client[]
  onSubmit: (values: InvoiceFormValues) => void
}

function InvoiceForm({ clients, onSubmit }: InvoiceFormProps) {
  const id = useId()
  const ids = {
    clientId: `${id}-client`,
    clientLabel: `${id}-client-label`,
    amount: `${id}-amount`,
    dueDate: `${id}-due`,
    status: `${id}-status`,
    statusLabel: `${id}-status-label`
  }
  const errorId = (field: FieldName) => `${id}-${field}-error`

  const [draft, setDraft] = useState<Draft>(emptyDraft)
  const [submitted, setSubmitted] = useState(false)
  const errors = submitted ? validate(draft, clients) : {}

  const update = <K extends keyof Draft>(key: K, value: Draft[K]) => {
    setDraft((prev) => ({ ...prev, [key]: value }))
  }

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    setSubmitted(true)
    const nextErrors = validate(draft, clients)
    const firstInvalid = fieldOrder.find((field) => nextErrors[field])
    if (firstInvalid || !draft.clientId) {
      document.getElementById(ids[firstInvalid ?? 'clientId'])?.focus()
      return
    }
    onSubmit({
      clientId: draft.clientId,
      amount: Math.round(Number(draft.amount) * 100) / 100,
      dueDate: draft.dueDate,
      status: draft.status
    })
  }

  const clientItems = clients.map((c) => ({ value: c.id, label: c.name }))
  const statusItems = statusOptions.map((s) => ({ value: s.value, label: s.label }))

  return (
    <form noValidate onSubmit={handleSubmit} className="flex flex-col gap-6">
      <FieldGroup className="gap-4">
        <Field data-invalid={errors.clientId ? true : undefined}>
          <FieldLabel id={ids.clientLabel} htmlFor={ids.clientId}>
            Client *
          </FieldLabel>
          <Select
            items={clientItems}
            value={draft.clientId}
            onValueChange={(value) => {
              if (typeof value === 'string') update('clientId', value)
            }}
          >
            <SelectTrigger
              id={ids.clientId}
              aria-labelledby={ids.clientLabel}
              aria-required="true"
              aria-invalid={errors.clientId ? true : undefined}
              aria-describedby={errors.clientId ? errorId('clientId') : undefined}
              className="w-full"
            >
              <SelectValue placeholder="Select a client" />
            </SelectTrigger>
            <SelectContent>
              {clientItems.map((item) => (
                <SelectItem key={item.value} value={item.value}>
                  {item.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          {errors.clientId && <FieldError id={errorId('clientId')}>{errors.clientId}</FieldError>}
        </Field>

        <div className="grid gap-4 sm:grid-cols-2">
          <Field data-invalid={errors.amount ? true : undefined}>
            <FieldLabel htmlFor={ids.amount}>Amount (USD) *</FieldLabel>
            <Input
              id={ids.amount}
              type="number"
              inputMode="decimal"
              min={0.01}
              step={0.01}
              value={draft.amount}
              onChange={(e) => update('amount', e.target.value)}
              required
              aria-invalid={errors.amount ? true : undefined}
              aria-describedby={errors.amount ? errorId('amount') : undefined}
            />
            {errors.amount && <FieldError id={errorId('amount')}>{errors.amount}</FieldError>}
          </Field>

          <Field data-invalid={errors.dueDate ? true : undefined}>
            <FieldLabel htmlFor={ids.dueDate}>Due date *</FieldLabel>
            <Input
              id={ids.dueDate}
              type="date"
              value={draft.dueDate}
              onChange={(e) => update('dueDate', e.target.value)}
              required
              aria-invalid={errors.dueDate ? true : undefined}
              aria-describedby={errors.dueDate ? errorId('dueDate') : undefined}
            />
            {errors.dueDate && <FieldError id={errorId('dueDate')}>{errors.dueDate}</FieldError>}
          </Field>
        </div>

        <Field>
          <FieldLabel id={ids.statusLabel} htmlFor={ids.status}>
            Status
          </FieldLabel>
          <Select
            items={statusItems}
            value={draft.status}
            onValueChange={(value) => {
              if (isInvoiceStatus(value)) update('status', value)
            }}
          >
            <SelectTrigger id={ids.status} aria-labelledby={ids.statusLabel} className="w-full">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {statusItems.map((item) => (
                <SelectItem key={item.value} value={item.value}>
                  {item.label}
                </SelectItem>
              ))}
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
