import { useEffect, useRef, useState } from 'react'
import type { FormEvent } from 'react'
import Box from '@mui/material/Box'
import Button from '@mui/material/Button'
import Dialog from '@mui/material/Dialog'
import DialogActions from '@mui/material/DialogActions'
import DialogContent from '@mui/material/DialogContent'
import DialogTitle from '@mui/material/DialogTitle'
import MenuItem from '@mui/material/MenuItem'
import Stack from '@mui/material/Stack'
import TextField from '@mui/material/TextField'
import { clients } from './data'
import type { InvoiceStatus } from './data'
import { statusLabels, statusOrder } from './utils'

export interface InvoiceInput {
  clientId: string
  amount: number
  dueDate: string
  status: InvoiceStatus
}

interface FormState {
  clientId: string
  amount: string
  dueDate: string
  status: InvoiceStatus
}

type Errors = Partial<Record<'clientId' | 'amount' | 'dueDate', string>>

const emptyForm: FormState = { clientId: '', amount: '', dueDate: '', status: 'draft' }

function validate(f: FormState): Errors {
  const e: Errors = {}
  if (!f.clientId) e.clientId = 'Choose a client'
  if (f.amount.trim() === '' || Number.isNaN(Number(f.amount))) e.amount = 'Enter an amount'
  else if (Number(f.amount) <= 0) e.amount = 'Amount must be greater than 0'
  if (!f.dueDate) e.dueDate = 'Due date is required'
  return e
}

interface Props {
  open: boolean
  onClose: () => void
  onExited: () => void
  onSave: (input: InvoiceInput) => void
}

export function InvoiceDialog({ open, onClose, onExited, onSave }: Props) {
  const [form, setForm] = useState<FormState>(emptyForm)
  const [errors, setErrors] = useState<Errors>({})
  const amountRef = useRef<HTMLInputElement>(null)
  const dueRef = useRef<HTMLInputElement>(null)
  const clientRef = useRef<HTMLInputElement>(null)

  useEffect(() => {
    if (open) {
      setForm(emptyForm)
      setErrors({})
    }
  }, [open])

  const set = <K extends keyof FormState>(key: K, value: FormState[K]) => {
    setForm((prev) => ({ ...prev, [key]: value }))
    if (key in errors) setErrors((prev) => ({ ...prev, [key]: undefined }))
  }

  const submit = (event: FormEvent) => {
    event.preventDefault()
    const found = validate(form)
    setErrors(found)
    if (Object.keys(found).length > 0) {
      if (found.clientId) clientRef.current?.focus()
      else if (found.amount) amountRef.current?.focus()
      else if (found.dueDate) dueRef.current?.focus()
      return
    }
    onSave({ clientId: form.clientId, amount: Number(form.amount), dueDate: form.dueDate, status: form.status })
  }

  return (
    <Dialog
      open={open}
      onClose={onClose}
      fullWidth
      maxWidth="sm"
      aria-labelledby="invoice-dialog-title"
      slotProps={{ transition: { onExited } }}
    >
      <Box component="form" onSubmit={submit} noValidate>
        <DialogTitle id="invoice-dialog-title">New invoice</DialogTitle>
        <DialogContent dividers>
          <Stack spacing={2.5} sx={{ pt: 1 }}>
            <TextField
              select
              label="Client"
              required
              autoFocus
              fullWidth
              value={form.clientId}
              onChange={(e) => set('clientId', e.target.value)}
              error={Boolean(errors.clientId)}
              helperText={errors.clientId}
              inputRef={clientRef}
            >
              {clients.map((c) => (
                <MenuItem key={c.id} value={c.id}>
                  {c.name}
                </MenuItem>
              ))}
            </TextField>
            <TextField
              label="Amount (USD)"
              type="number"
              required
              fullWidth
              value={form.amount}
              onChange={(e) => set('amount', e.target.value)}
              error={Boolean(errors.amount)}
              helperText={errors.amount ?? 'Greater than 0'}
              inputRef={amountRef}
              slotProps={{ htmlInput: { min: 0, step: 0.01 } }}
            />
            <TextField
              label="Due date"
              type="date"
              required
              fullWidth
              value={form.dueDate}
              onChange={(e) => set('dueDate', e.target.value)}
              error={Boolean(errors.dueDate)}
              helperText={errors.dueDate}
              inputRef={dueRef}
              slotProps={{ inputLabel: { shrink: true } }}
            />
            <TextField
              select
              label="Status"
              fullWidth
              value={form.status}
              onChange={(e) => set('status', e.target.value as InvoiceStatus)}
            >
              {statusOrder.map((s) => (
                <MenuItem key={s} value={s}>
                  {statusLabels[s]}
                </MenuItem>
              ))}
            </TextField>
          </Stack>
        </DialogContent>
        <DialogActions sx={{ px: 3, py: 2 }}>
          <Button onClick={onClose} color="inherit">
            Cancel
          </Button>
          <Button type="submit" variant="contained">
            Create invoice
          </Button>
        </DialogActions>
      </Box>
    </Dialog>
  )
}
