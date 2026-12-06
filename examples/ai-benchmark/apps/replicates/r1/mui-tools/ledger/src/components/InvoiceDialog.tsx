import { useState, type FormEvent } from 'react'
import Button from '@mui/material/Button'
import Dialog from '@mui/material/Dialog'
import DialogActions from '@mui/material/DialogActions'
import DialogContent from '@mui/material/DialogContent'
import DialogTitle from '@mui/material/DialogTitle'
import MenuItem from '@mui/material/MenuItem'
import Stack from '@mui/material/Stack'
import TextField from '@mui/material/TextField'
import { clients, type InvoiceStatus } from '../data'
import { isStatus, statusLabels, statusOrder } from '../format'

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

const initialState: FormState = { clientId: '', amount: '', dueDate: '', status: 'draft' }

function validate(form: FormState): Errors {
  const errors: Errors = {}
  if (!form.clientId) errors.clientId = 'Client is required'
  const amount = Number(form.amount)
  if (form.amount.trim() === '' || Number.isNaN(amount)) errors.amount = 'Amount is required'
  else if (amount <= 0) errors.amount = 'Amount must be greater than 0'
  if (!form.dueDate) errors.dueDate = 'Due date is required'
  return errors
}

interface FormProps {
  onCancel: () => void
  onSubmit: (input: InvoiceInput) => void
}

function InvoiceForm({ onCancel, onSubmit }: FormProps) {
  const [form, setForm] = useState<FormState>(initialState)
  const [errors, setErrors] = useState<Errors>({})
  const [submitted, setSubmitted] = useState(false)

  const update = (patch: Partial<FormState>) => {
    const next = { ...form, ...patch }
    setForm(next)
    if (submitted) setErrors(validate(next))
  }

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    setSubmitted(true)
    const found = validate(form)
    setErrors(found)
    if (Object.keys(found).length > 0) return
    onSubmit({
      clientId: form.clientId,
      amount: Number(form.amount),
      dueDate: form.dueDate,
      status: form.status
    })
  }

  return (
    <form onSubmit={handleSubmit} noValidate>
      <DialogTitle id="invoice-dialog-title">New invoice</DialogTitle>
      <DialogContent>
        <Stack spacing={2} sx={{ pt: 1 }}>
          <TextField
            select
            label="Client"
            required
            autoFocus
            value={form.clientId}
            onChange={e => update({ clientId: e.target.value })}
            error={Boolean(errors.clientId)}
            helperText={errors.clientId}
            fullWidth
            slotProps={{ select: { displayEmpty: true }, inputLabel: { shrink: true } }}
          >
            <MenuItem value="" disabled>
              Select a client
            </MenuItem>
            {clients.map(c => (
              <MenuItem key={c.id} value={c.id}>
                {c.name}
              </MenuItem>
            ))}
          </TextField>
          <TextField
            label="Amount (USD)"
            type="number"
            required
            value={form.amount}
            onChange={e => update({ amount: e.target.value })}
            error={Boolean(errors.amount)}
            helperText={errors.amount ?? 'Enter an amount greater than 0'}
            slotProps={{ htmlInput: { min: 0, step: 0.01 } }}
            fullWidth
          />
          <TextField
            label="Due date"
            type="date"
            required
            value={form.dueDate}
            onChange={e => update({ dueDate: e.target.value })}
            error={Boolean(errors.dueDate)}
            helperText={errors.dueDate}
            slotProps={{ inputLabel: { shrink: true } }}
            fullWidth
          />
          <TextField
            select
            label="Status"
            value={form.status}
            onChange={e => {
              const v = e.target.value
              if (isStatus(v)) update({ status: v })
            }}
            fullWidth
          >
            {statusOrder.map(s => (
              <MenuItem key={s} value={s}>
                {statusLabels[s]}
              </MenuItem>
            ))}
          </TextField>
        </Stack>
      </DialogContent>
      <DialogActions sx={{ px: 3, pb: 2 }}>
        <Button onClick={onCancel}>Cancel</Button>
        <Button type="submit" variant="contained">
          Create invoice
        </Button>
      </DialogActions>
    </form>
  )
}

interface Props {
  open: boolean
  formKey: number
  onClose: () => void
  onExited: () => void
  onSubmit: (input: InvoiceInput) => void
}

export function InvoiceDialog({ open, formKey, onClose, onExited, onSubmit }: Props) {
  return (
    <Dialog
      open={open}
      onClose={onClose}
      fullWidth
      maxWidth="sm"
      aria-labelledby="invoice-dialog-title"
      disableRestoreFocus
      slotProps={{ transition: { onExited } }}
    >
      <InvoiceForm key={formKey} onCancel={onClose} onSubmit={onSubmit} />
    </Dialog>
  )
}
