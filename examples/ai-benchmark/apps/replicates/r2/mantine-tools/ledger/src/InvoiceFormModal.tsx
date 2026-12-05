import { useState } from 'react'
import type { FormEvent } from 'react'
import { Button, Group, Modal, NumberInput, Select, Stack, TextInput } from '@mantine/core'
import { clients } from './data'
import type { InvoiceStatus } from './data'
import { isStatus, STATUS_OPTIONS } from './format'

export interface InvoiceInput {
  clientId: string
  amount: number
  dueDate: string
  status: InvoiceStatus
}

interface Values {
  clientId: string | null
  amount: number | string
  dueDate: string
  status: InvoiceStatus
}

type Field = 'clientId' | 'amount' | 'dueDate'
type Errors = Partial<Record<Field, string>>

const FIELD_IDS: Record<Field, string> = {
  clientId: 'invoice-client',
  amount: 'invoice-amount',
  dueDate: 'invoice-due'
}

const CLIENT_OPTIONS = clients.map(client => ({ value: client.id, label: client.name }))

function validate(values: Values): Errors {
  const errors: Errors = {}
  if (!values.clientId) errors.clientId = 'Choose a client'
  if (typeof values.amount !== 'number' || Number.isNaN(values.amount) || values.amount <= 0) {
    errors.amount = 'Enter an amount greater than 0'
  }
  if (!values.dueDate) errors.dueDate = 'Choose a due date'
  return errors
}

interface InvoiceFormProps {
  onCancel: () => void
  onSave: (input: InvoiceInput) => void
}

function InvoiceForm({ onCancel, onSave }: InvoiceFormProps) {
  const [values, setValues] = useState<Values>({ clientId: null, amount: '', dueDate: '', status: 'draft' })
  const [errors, setErrors] = useState<Errors>({})

  const update = <K extends keyof Values>(key: K, value: Values[K]) => {
    setValues(current => ({ ...current, [key]: value }))
    if (key in errors) setErrors(current => ({ ...current, [key]: undefined }))
  }

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    const found = validate(values)
    setErrors(found)
    const first = (Object.keys(FIELD_IDS) as Field[]).find(field => found[field])
    if (first) {
      document.getElementById(FIELD_IDS[first])?.focus()
      return
    }
    if (values.clientId && typeof values.amount === 'number') {
      onSave({ clientId: values.clientId, amount: values.amount, dueDate: values.dueDate, status: values.status })
    }
  }

  return (
    <form onSubmit={handleSubmit} noValidate>
      <Stack gap="md">
        <Select
          id={FIELD_IDS.clientId}
          data-autofocus
          label="Client"
          placeholder="Select a client"
          withAsterisk
          allowDeselect={false}
          data={CLIENT_OPTIONS}
          value={values.clientId}
          onChange={value => update('clientId', value)}
          error={errors.clientId}
        />
        <NumberInput
          id={FIELD_IDS.amount}
          label="Amount"
          placeholder="0.00"
          withAsterisk
          min={0}
          decimalScale={2}
          allowNegative={false}
          thousandSeparator=","
          prefix="$"
          value={values.amount}
          onChange={value => update('amount', value)}
          error={errors.amount}
        />
        <Group grow align="flex-start" wrap="wrap">
          <TextInput
            id={FIELD_IDS.dueDate}
            type="date"
            label="Due date"
            withAsterisk
            value={values.dueDate}
            onChange={event => update('dueDate', event.currentTarget.value)}
            error={errors.dueDate}
          />
          <Select
            label="Status"
            placeholder="Select a status"
            allowDeselect={false}
            data={STATUS_OPTIONS}
            value={values.status}
            onChange={value => {
              if (isStatus(value)) update('status', value)
            }}
          />
        </Group>
        <Group justify="flex-end" mt="xs">
          <Button variant="default" onClick={onCancel}>
            Cancel
          </Button>
          <Button type="submit">Create invoice</Button>
        </Group>
      </Stack>
    </form>
  )
}

interface InvoiceFormModalProps {
  opened: boolean
  onClose: () => void
  onSave: (input: InvoiceInput) => void
}

export function InvoiceFormModal({ opened, onClose, onSave }: InvoiceFormModalProps) {
  return (
    <Modal
      opened={opened}
      onClose={onClose}
      title="New invoice"
      centered
      trapFocus
      closeOnEscape
      returnFocus
      closeButtonProps={{ 'aria-label': 'Close dialog' }}
    >
      <InvoiceForm onCancel={onClose} onSave={onSave} />
    </Modal>
  )
}
