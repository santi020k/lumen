import { Button, Group, NumberInput, Select, SimpleGrid, Stack, TextInput } from '@mantine/core'
import { type FormEvent, useRef, useState } from 'react'
import { type Invoice, type InvoiceStatus, clients } from '../../data'
import { STATUS_OPTIONS, isInvoiceStatus } from '../../lib/format'

export type InvoiceDraft = Pick<Invoice, 'clientId' | 'amount' | 'dueDate' | 'status'>

interface FormValues {
  clientId: string | null
  amount: number | string
  dueDate: string
  status: InvoiceStatus
}

type FormErrors = Partial<Record<'clientId' | 'amount' | 'dueDate', string>>

const CLIENT_OPTIONS = clients.map((client) => ({ value: client.id, label: client.name }))

function validate(values: FormValues): FormErrors {
  const errors: FormErrors = {}

  if (!values.clientId) errors.clientId = 'Choose a client'

  if (values.amount === '') errors.amount = 'Enter an amount'
  else if (typeof values.amount !== 'number' || values.amount <= 0) errors.amount = 'Amount must be greater than 0'

  if (values.dueDate.length === 0) errors.dueDate = 'Enter a due date'
  else if (Number.isNaN(Date.parse(values.dueDate))) errors.dueDate = 'Enter a valid date'

  return errors
}

interface InvoiceFormProps {
  onSubmit: (draft: InvoiceDraft) => void
  onCancel: () => void
}

export function InvoiceForm({ onSubmit, onCancel }: InvoiceFormProps) {
  const formRef = useRef<HTMLFormElement>(null)
  const [values, setValues] = useState<FormValues>({ clientId: null, amount: '', dueDate: '', status: 'draft' })
  const [errors, setErrors] = useState<FormErrors>({})

  const setField = <K extends keyof FormValues>(key: K, value: FormValues[K]) => {
    setValues((current) => ({ ...current, [key]: value }))
    if (key in errors) {
      setErrors((current) => {
        const next = { ...current }
        delete next[key as keyof FormErrors]
        return next
      })
    }
  }

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    const nextErrors = validate(values)
    setErrors(nextErrors)

    if (Object.keys(nextErrors).length > 0 || !values.clientId || typeof values.amount !== 'number') {
      requestAnimationFrame(() => {
        formRef.current?.querySelector<HTMLElement>('[aria-invalid="true"]')?.focus()
      })
      return
    }

    onSubmit({
      clientId: values.clientId,
      amount: values.amount,
      dueDate: values.dueDate,
      status: values.status
    })
  }

  return (
    <form ref={formRef} onSubmit={handleSubmit} noValidate>
      <Stack gap="md">
        <Select
          label="Client"
          placeholder="Pick a client"
          required
          data-autofocus
          data={CLIENT_OPTIONS}
          allowDeselect={false}
          value={values.clientId}
          onChange={(value) => setField('clientId', value)}
          error={errors.clientId}
        />
        <SimpleGrid cols={{ base: 1, sm: 2 }} spacing="md" verticalSpacing="md">
          <NumberInput
            label="Amount"
            placeholder="$0.00"
            required
            prefix="$"
            thousandSeparator=","
            decimalScale={2}
            allowNegative={false}
            hideControls
            value={values.amount}
            onChange={(value) => setField('amount', value)}
            error={errors.amount}
          />
          <TextInput
            type="date"
            label="Due date"
            placeholder="YYYY-MM-DD"
            required
            value={values.dueDate}
            onChange={(event) => setField('dueDate', event.currentTarget.value)}
            error={errors.dueDate}
          />
        </SimpleGrid>
        <Select
          label="Status"
          placeholder="Status"
          data={STATUS_OPTIONS}
          allowDeselect={false}
          value={values.status}
          onChange={(value) => {
            if (isInvoiceStatus(value)) setField('status', value)
          }}
        />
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
