import { Button, Group, NumberInput, Select, SimpleGrid, Stack, TextInput } from '@mantine/core'
import { useRef, useState, type FormEvent } from 'react'
import type { Client } from '../../../data'
import { STATUS_OPTIONS, isInvoiceStatus } from '../../../invoiceStatus'
import {
  EMPTY_INVOICE,
  firstInvalidField,
  validateInvoice,
  type InvoiceFormErrors,
  type InvoiceFormField,
  type InvoiceFormValues
} from './validation'
import classes from './InvoiceForm.module.css'

interface InvoiceFormProps {
  clients: Client[]
  onSubmit: (values: InvoiceFormValues) => void
  onCancel: () => void
}

const STATUS_SELECT_OPTIONS = STATUS_OPTIONS.map(({ value, label }) => ({ value, label }))

export function InvoiceForm({ clients, onSubmit, onCancel }: InvoiceFormProps) {
  const [values, setValues] = useState<InvoiceFormValues>(EMPTY_INVOICE)
  const [errors, setErrors] = useState<InvoiceFormErrors>({})
  const fieldRefs = {
    clientId: useRef<HTMLInputElement>(null),
    amount: useRef<HTMLInputElement>(null),
    dueDate: useRef<HTMLInputElement>(null)
  }

  const setField = <K extends InvoiceFormField>(field: K, value: InvoiceFormValues[K]) => {
    setValues((current) => ({ ...current, [field]: value }))
    setErrors((current) => (current[field] ? { ...current, [field]: undefined } : current))
  }

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    const nextErrors = validateInvoice(values)
    setErrors(nextErrors)
    const firstInvalid = firstInvalidField(nextErrors)
    if (firstInvalid) {
      if (firstInvalid !== 'status') fieldRefs[firstInvalid].current?.focus()
      return
    }
    onSubmit(values)
  }

  const clientOptions = clients.map((client) => ({ value: client.id, label: client.name }))

  return (
    <form onSubmit={handleSubmit} noValidate aria-label="New invoice">
      <Stack gap="md">
        <SimpleGrid cols={{ base: 1, sm: 2 }} className={classes.row}>
          <Select
            ref={fieldRefs.clientId}
            label="Client"
            placeholder="Choose a client"
            withAsterisk
            aria-required
            data-autofocus
            data={clientOptions}
            allowDeselect={false}
            value={values.clientId}
            onChange={(value) => setField('clientId', value)}
            error={errors.clientId}
          />
          <NumberInput
            ref={fieldRefs.amount}
            label="Amount"
            placeholder="$0.00"
            withAsterisk
            aria-required
            prefix="$"
            thousandSeparator=","
            decimalScale={2}
            allowNegative={false}
            hideControls
            value={values.amount}
            onChange={(value) => setField('amount', value)}
            error={errors.amount}
          />
        </SimpleGrid>
        <SimpleGrid cols={{ base: 1, sm: 2 }} className={classes.row}>
          <TextInput
            ref={fieldRefs.dueDate}
            type="date"
            label="Due date"
            placeholder="YYYY-MM-DD"
            withAsterisk
            aria-required
            value={values.dueDate}
            onChange={(event) => setField('dueDate', event.currentTarget.value)}
            error={errors.dueDate}
          />
          <Select
            label="Status"
            placeholder="Status"
            data={STATUS_SELECT_OPTIONS}
            allowDeselect={false}
            value={values.status}
            onChange={(value) => {
              if (value && isInvoiceStatus(value)) setField('status', value)
            }}
          />
        </SimpleGrid>
        <Group justify="flex-end" gap="sm" mt="xs">
          <Button variant="default" onClick={onCancel}>
            Cancel
          </Button>
          <Button type="submit">Create invoice</Button>
        </Group>
      </Stack>
    </form>
  )
}
