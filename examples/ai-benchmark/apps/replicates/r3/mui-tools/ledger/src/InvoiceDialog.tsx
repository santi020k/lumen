import { useRef, useState, type SyntheticEvent } from 'react'
import Box from '@mui/material/Box'
import Button from '@mui/material/Button'
import Dialog from '@mui/material/Dialog'
import DialogActions from '@mui/material/DialogActions'
import DialogContent from '@mui/material/DialogContent'
import DialogTitle from '@mui/material/DialogTitle'
import MenuItem from '@mui/material/MenuItem'
import Stack from '@mui/material/Stack'
import TextField from '@mui/material/TextField'
import { clients, type InvoiceStatus } from './data'
import { isStatus, statusMeta, statusOrder } from './format'

export interface InvoiceFormValues {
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

type Field = 'clientId' | 'amount' | 'dueDate'
type Errors = Partial<Record<Field, string>>

const initial: FormState = { clientId: '', amount: '', dueDate: '', status: 'draft' }

function validate(state: FormState): Errors {
  const errors: Errors = {}

  if (!state.clientId) errors.clientId = 'Choose a client.'

  if (state.amount.trim() === '') errors.amount = 'Enter an amount.'
  else if (!Number.isFinite(Number(state.amount)) || Number(state.amount) <= 0) {
    errors.amount = 'Amount must be a number greater than 0.'
  }

  if (!state.dueDate) errors.dueDate = 'Choose a due date.'
  else if (Number.isNaN(Date.parse(state.dueDate))) errors.dueDate = 'Enter a valid due date.'

  return errors
}

interface Props {
  open: boolean
  onClose: () => void
  onExited: () => void
  onSubmit: (values: InvoiceFormValues) => void
}

/** Mount with a fresh `key` each time it opens so the form starts empty. */
export function InvoiceDialog({ open, onClose, onExited, onSubmit }: Props) {
  const [state, setState] = useState<FormState>(initial)
  const [touched, setTouched] = useState<Partial<Record<Field, boolean>>>({})
  const [submitted, setSubmitted] = useState(false)
  const clientRef = useRef<HTMLInputElement>(null)
  const amountRef = useRef<HTMLInputElement>(null)
  const dueRef = useRef<HTMLInputElement>(null)

  const errors = validate(state)
  const shown = (field: Field): string | undefined => (touched[field] || submitted ? errors[field] : undefined)
  const touch = (field: Field) => () => setTouched(prev => ({ ...prev, [field]: true }))
  const update = <K extends keyof FormState>(key: K, value: FormState[K]) =>
    setState(prev => ({ ...prev, [key]: value }))

  const handleSubmit = (event: SyntheticEvent) => {
    event.preventDefault()
    setSubmitted(true)

    if (errors.clientId) return clientRef.current?.focus()
    if (errors.amount) return amountRef.current?.focus()
    if (errors.dueDate) return dueRef.current?.focus()

    onSubmit({
      clientId: state.clientId,
      amount: Number(state.amount),
      dueDate: state.dueDate,
      status: state.status
    })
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
      <Box
        component="form"
        noValidate
        onSubmit={handleSubmit}
        sx={{ display: 'flex', flexDirection: 'column', minHeight: 0, overflowY: 'auto' }}
      >
        <DialogTitle id="invoice-dialog-title">New invoice</DialogTitle>
        <DialogContent>
          <Stack spacing={2.5} sx={{ pt: 1 }}>
            <TextField
              select
              label="Client"
              required
              autoFocus
              fullWidth
              value={state.clientId}
              onChange={e => update('clientId', e.target.value)}
              onBlur={touch('clientId')}
              error={Boolean(shown('clientId'))}
              helperText={shown('clientId')}
              inputRef={clientRef}
            >
              {clients.map(client => (
                <MenuItem key={client.id} value={client.id}>
                  {client.name}
                </MenuItem>
              ))}
            </TextField>
            <TextField
              label="Amount (USD)"
              type="number"
              required
              fullWidth
              value={state.amount}
              onChange={e => update('amount', e.target.value)}
              onBlur={touch('amount')}
              error={Boolean(shown('amount'))}
              helperText={shown('amount')}
              inputRef={amountRef}
              slotProps={{ htmlInput: { min: 0, step: 'any' } }}
            />
            <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2.5}>
              <TextField
                label="Due date"
                type="date"
                required
                fullWidth
                value={state.dueDate}
                onChange={e => update('dueDate', e.target.value)}
                onBlur={touch('dueDate')}
                error={Boolean(shown('dueDate'))}
                helperText={shown('dueDate')}
                inputRef={dueRef}
                slotProps={{ inputLabel: { shrink: true } }}
              />
              <TextField
                select
                label="Status"
                fullWidth
                value={state.status}
                onChange={e => {
                  if (isStatus(e.target.value)) update('status', e.target.value)
                }}
              >
                {statusOrder.map(status => (
                  <MenuItem key={status} value={status}>
                    {statusMeta[status].label}
                  </MenuItem>
                ))}
              </TextField>
            </Stack>
          </Stack>
        </DialogContent>
        <DialogActions sx={{ px: 3, pb: 2 }}>
          <Button onClick={onClose}>Cancel</Button>
          <Button type="submit" variant="contained">
            Create invoice
          </Button>
        </DialogActions>
      </Box>
    </Dialog>
  )
}
