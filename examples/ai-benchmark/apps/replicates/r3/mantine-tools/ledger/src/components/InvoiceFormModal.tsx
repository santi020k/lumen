import { useState } from 'react'
import type { FormEvent } from 'react'
import { Button, Group, Modal, NumberInput, Select, Stack, TextInput } from '@mantine/core'
import type { InvoiceStatus } from '../data'
import { clientOptions, isStatus, statusOptions } from '../format'

export interface InvoiceValues {
  clientId: string
  amount: number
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
const FIELD_ORDER: Field[] = ['clientId', 'amount', 'dueDate']

interface InvoiceFormProps {
  onSubmit: (values: InvoiceValues) => void
  onCancel: () => void
}

function InvoiceForm({ onSubmit, onCancel }: InvoiceFormProps) {
  const [clientId, setClientId] = useState<string | null>(null)
  const [amount, setAmount] = useState<number | string>('')
  const [dueDate, setDueDate] = useState('')
  const [status, setStatus] = useState<InvoiceStatus>('draft')
  const [errors, setErrors] = useState<Errors>({})

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    const next: Errors = {}
    if (clientId === null) next.clientId = 'Choose a client'
    if (typeof amount !== 'number' || Number.isNaN(amount) || amount <= 0) {
      next.amount = 'Enter an amount greater than 0'
    }
    if (dueDate === '') next.dueDate = 'Choose a due date'
    setErrors(next)

    const firstInvalid = FIELD_ORDER.find((key) => next[key])
    if (firstInvalid) {
      document.getElementById(FIELD_IDS[firstInvalid])?.focus()
      return
    }
    if (clientId === null || typeof amount !== 'number') return
    onSubmit({ clientId, amount, dueDate, status })
  }

  return (
    <form onSubmit={handleSubmit} noValidate>
      <Stack gap="md">
        <Select
          id={FIELD_IDS.clientId}
          label="Client"
          placeholder="Choose a client"
          data={clientOptions}
          allowDeselect={false}
          withAsterisk
          data-autofocus
          value={clientId}
          onChange={setClientId}
          error={errors.clientId}
        />
        <NumberInput
          id={FIELD_IDS.amount}
          label="Amount (USD)"
          placeholder="0.00"
          min={0}
          allowNegative={false}
          decimalScale={2}
          thousandSeparator=","
          prefix="$"
          withAsterisk
          value={amount}
          onChange={setAmount}
          error={errors.amount}
        />
        <TextInput
          id={FIELD_IDS.dueDate}
          type="date"
          label="Due date"
          placeholder="YYYY-MM-DD"
          withAsterisk
          value={dueDate}
          onChange={(e) => setDueDate(e.currentTarget.value)}
          error={errors.dueDate}
        />
        <Select
          label="Status"
          placeholder="Choose a status"
          data={statusOptions}
          allowDeselect={false}
          value={status}
          onChange={(v) => isStatus(v) && setStatus(v)}
        />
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
  onExitTransitionEnd: () => void
  onSubmit: (values: InvoiceValues) => void
}

export function InvoiceFormModal({ opened, onClose, onExitTransitionEnd, onSubmit }: InvoiceFormModalProps) {
  return (
    <Modal
      opened={opened}
      onClose={onClose}
      onExitTransitionEnd={onExitTransitionEnd}
      title="New invoice"
      returnFocus={false}
      closeOnClickOutside={false}
      closeButtonProps={{ 'aria-label': 'Close dialog' }}
      centered
    >
      <InvoiceForm onSubmit={onSubmit} onCancel={onClose} />
    </Modal>
  )
}
