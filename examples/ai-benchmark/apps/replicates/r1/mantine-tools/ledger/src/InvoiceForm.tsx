import { useEffect, useRef, useState, type FormEvent } from 'react'
import { Button, Group, NumberInput, Select, Stack, TextInput } from '@mantine/core'
import { clients, type InvoiceStatus } from './data'
import { isStatus, statusOptions } from './utils'

export interface InvoiceValues {
  clientId: string
  amount: number
  dueDate: string
  status: InvoiceStatus
}

interface Draft {
  clientId: string | null
  amount: number | string
  dueDate: string
  status: InvoiceStatus
}

type Errors = Partial<Record<'clientId' | 'amount' | 'dueDate', string>>

interface Props {
  onCancel: () => void
  onSubmit: (values: InvoiceValues) => void
}

const clientOptions = clients.map((c) => ({ value: c.id, label: c.name }))

function validate(d: Draft): Errors {
  const errors: Errors = {}
  if (!d.clientId) errors.clientId = 'Choose a client'
  if (typeof d.amount !== 'number' || Number.isNaN(d.amount) || d.amount <= 0) {
    errors.amount = 'Enter an amount greater than 0'
  }
  if (!/^\d{4}-\d{2}-\d{2}$/.test(d.dueDate)) errors.dueDate = 'Due date is required'
  return errors
}

export function InvoiceForm({ onCancel, onSubmit }: Props) {
  const [draft, setDraft] = useState<Draft>({ clientId: null, amount: '', dueDate: '', status: 'draft' })
  const [errors, setErrors] = useState<Errors>({})
  const [attempts, setAttempts] = useState(0)
  const formRef = useRef<HTMLFormElement>(null)

  useEffect(() => {
    if (attempts === 0) return
    formRef.current?.querySelector<HTMLElement>('[aria-invalid="true"]')?.focus()
  }, [attempts])

  const update = <K extends keyof Draft>(key: K, value: Draft[K]) =>
    setDraft((d) => ({ ...d, [key]: value }))

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    const found = validate(draft)
    setErrors(found)
    if (Object.keys(found).length > 0) {
      setAttempts((n) => n + 1)
      return
    }
    if (!draft.clientId || typeof draft.amount !== 'number') return
    onSubmit({
      clientId: draft.clientId,
      amount: draft.amount,
      dueDate: draft.dueDate,
      status: draft.status
    })
  }

  return (
    <form onSubmit={handleSubmit} ref={formRef} noValidate aria-label="New invoice">
      <Stack gap="sm">
        <Select
          label="Client"
          placeholder="Choose a client"
          withAsterisk
          data={clientOptions}
          value={draft.clientId}
          onChange={(v) => update('clientId', v)}
          allowDeselect={false}
          error={errors.clientId}
          comboboxProps={{ withinPortal: false }}
        />
        <NumberInput
          label="Amount"
          placeholder="0.00"
          withAsterisk
          prefix="$"
          thousandSeparator=","
          decimalScale={2}
          min={0}
          allowNegative={false}
          hideControls
          value={draft.amount}
          onChange={(v) => update('amount', v)}
          error={errors.amount}
        />
        <TextInput
          label="Due date"
          type="date"
          placeholder="YYYY-MM-DD"
          withAsterisk
          value={draft.dueDate}
          onChange={(e) => update('dueDate', e.currentTarget.value)}
          error={errors.dueDate}
        />
        <Select
          label="Status"
          placeholder="Choose a status"
          data={statusOptions}
          value={draft.status}
          onChange={(v) => {
            if (isStatus(v)) update('status', v)
          }}
          allowDeselect={false}
          comboboxProps={{ withinPortal: false }}
        />
        <Group justify="flex-end" mt="sm">
          <Button variant="default" onClick={onCancel}>
            Cancel
          </Button>
          <Button type="submit">Create invoice</Button>
        </Group>
      </Stack>
    </form>
  )
}
