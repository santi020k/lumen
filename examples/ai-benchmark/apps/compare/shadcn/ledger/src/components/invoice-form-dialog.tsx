import { type FormEvent, type RefObject, useId, useRef, useState } from 'react'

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
import { InputGroup, InputGroupAddon, InputGroupInput, InputGroupText } from '@/components/ui/input-group'
import { Input } from '@/components/ui/input'
import { Select, SelectContent, SelectGroup, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import type { Client, InvoiceStatus } from '@/data'
import { statusLabels, statusOrder } from '@/lib/invoices'

export interface InvoiceInput {
  clientId: string
  amount: number
  dueDate: string
  status: InvoiceStatus
}

interface FormValues {
  clientId: string | null
  amount: string
  dueDate: string
  status: InvoiceStatus
}

type FieldName = 'clientId' | 'amount' | 'dueDate'
type FormErrors = Partial<Record<FieldName, string>>

const fieldOrder: readonly FieldName[] = ['clientId', 'amount', 'dueDate']

const initialValues: FormValues = { clientId: null, amount: '', dueDate: '', status: 'draft' }

function validate(values: FormValues): FormErrors {
  const errors: FormErrors = {}
  const amount = Number(values.amount)

  if (!values.clientId) errors.clientId = 'Choose a client.'

  if (values.amount.trim() === '') errors.amount = 'Enter an amount.'
  else if (!Number.isFinite(amount)) errors.amount = 'Amount must be a number.'
  else if (amount <= 0) errors.amount = 'Amount must be greater than 0.'

  if (!values.dueDate) errors.dueDate = 'Choose a due date.'
  else if (Number.isNaN(Date.parse(values.dueDate))) errors.dueDate = 'Enter a valid date.'

  return errors
}

interface InvoiceFormDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  clients: readonly Client[]
  onSubmit: (input: InvoiceInput) => void
  /** Element that receives focus when the dialog closes. */
  finalFocus: () => HTMLElement | null
  /** Changes on every open so the form starts fresh. */
  formKey: number
}

export function InvoiceFormDialog({ open, onOpenChange, clients, onSubmit, finalFocus, formKey }: InvoiceFormDialogProps) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent finalFocus={finalFocus} className="max-h-[calc(100svh-2rem)] overflow-y-auto sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>New invoice</DialogTitle>
          <DialogDescription>Bill a client. New invoices start as drafts unless you choose another status.</DialogDescription>
        </DialogHeader>
        <InvoiceForm key={formKey} clients={clients} onSubmit={onSubmit} />
      </DialogContent>
    </Dialog>
  )
}

function InvoiceForm({ clients, onSubmit }: { clients: readonly Client[]; onSubmit: (input: InvoiceInput) => void }) {
  const id = useId()
  const [values, setValues] = useState<FormValues>(initialValues)
  const [submitted, setSubmitted] = useState(false)
  const errors = submitted ? validate(values) : {}

  const clientRef = useRef<HTMLButtonElement>(null)
  const amountRef = useRef<HTMLInputElement>(null)
  const dueRef = useRef<HTMLInputElement>(null)
  const refs: Record<FieldName, RefObject<HTMLElement | null>> = {
    clientId: clientRef,
    amount: amountRef,
    dueDate: dueRef
  }

  const clientItems = clients.map((client) => ({ label: client.name, value: client.id }))
  const statusItems = statusOrder.map((status) => ({ label: statusLabels[status], value: status }))

  function update<K extends keyof FormValues>(key: K, value: FormValues[K]) {
    setValues((current) => ({ ...current, [key]: value }))
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setSubmitted(true)

    const nextErrors = validate(values)
    const firstInvalid = fieldOrder.find((field) => nextErrors[field])

    if (firstInvalid || !values.clientId) {
      if (firstInvalid) refs[firstInvalid].current?.focus()

      return
    }

    onSubmit({
      clientId: values.clientId,
      amount: Math.round(Number(values.amount) * 100) / 100,
      dueDate: values.dueDate,
      status: values.status
    })
  }

  const fieldIds = {
    client: `${id}-client`,
    clientLabel: `${id}-client-label`,
    amount: `${id}-amount`,
    due: `${id}-due`,
    status: `${id}-status`,
    statusLabel: `${id}-status-label`
  }

  return (
    <form noValidate onSubmit={handleSubmit} className="flex flex-col gap-4">
      <FieldGroup>
        <Field data-invalid={errors.clientId ? true : undefined}>
          <FieldLabel id={fieldIds.clientLabel} htmlFor={fieldIds.client}>
            Client
          </FieldLabel>
          <Select
            items={clientItems}
            value={values.clientId}
            onValueChange={(value) => update('clientId', value)}
          >
            <SelectTrigger
              ref={clientRef}
              id={fieldIds.client}
              aria-labelledby={fieldIds.clientLabel}
              aria-required="true"
              aria-invalid={errors.clientId ? true : undefined}
              aria-describedby={errors.clientId ? `${fieldIds.client}-error` : undefined}
              className="w-full"
            >
              <SelectValue placeholder="Choose a client" />
            </SelectTrigger>
            <SelectContent>
              <SelectGroup>
                {clientItems.map((item) => (
                  <SelectItem key={item.value} value={item.value}>
                    {item.label}
                  </SelectItem>
                ))}
              </SelectGroup>
            </SelectContent>
          </Select>
          {errors.clientId && <FieldError id={`${fieldIds.client}-error`}>{errors.clientId}</FieldError>}
        </Field>

        <div className="grid gap-4 sm:grid-cols-2">
          <Field data-invalid={errors.amount ? true : undefined}>
            <FieldLabel htmlFor={fieldIds.amount}>Amount (USD)</FieldLabel>
            <InputGroup>
              <InputGroupAddon>
                <InputGroupText aria-hidden="true">$</InputGroupText>
              </InputGroupAddon>
              <InputGroupInput
                ref={amountRef}
                id={fieldIds.amount}
                type="number"
                inputMode="decimal"
                min={0.01}
                step={0.01}
                placeholder="0.00"
                value={values.amount}
                onChange={(event) => update('amount', event.target.value)}
                required
                aria-required="true"
                aria-invalid={errors.amount ? true : undefined}
                aria-describedby={errors.amount ? `${fieldIds.amount}-error` : undefined}
              />
            </InputGroup>
            {errors.amount && <FieldError id={`${fieldIds.amount}-error`}>{errors.amount}</FieldError>}
          </Field>

          <Field data-invalid={errors.dueDate ? true : undefined}>
            <FieldLabel htmlFor={fieldIds.due}>Due date</FieldLabel>
            <Input
              ref={dueRef}
              id={fieldIds.due}
              type="date"
              value={values.dueDate}
              onChange={(event) => update('dueDate', event.target.value)}
              required
              aria-required="true"
              aria-invalid={errors.dueDate ? true : undefined}
              aria-describedby={errors.dueDate ? `${fieldIds.due}-error` : undefined}
            />
            {errors.dueDate && <FieldError id={`${fieldIds.due}-error`}>{errors.dueDate}</FieldError>}
          </Field>
        </div>

        <Field>
          <FieldLabel id={fieldIds.statusLabel} htmlFor={fieldIds.status}>
            Status
          </FieldLabel>
          <Select
            items={statusItems}
            value={values.status}
            onValueChange={(value) => {
              if (value) update('status', value)
            }}
          >
            <SelectTrigger id={fieldIds.status} aria-labelledby={fieldIds.statusLabel} className="w-full">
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
        </Field>
      </FieldGroup>

      <DialogFooter>
        <DialogClose render={<Button variant="outline" type="button" />}>Cancel</DialogClose>
        <Button type="submit">Create invoice</Button>
      </DialogFooter>
    </form>
  )
}
