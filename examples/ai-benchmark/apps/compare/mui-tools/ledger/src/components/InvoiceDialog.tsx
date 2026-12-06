import { useId, useRef, useState } from 'react'
import type { FormEvent } from 'react'
import Button from '@mui/material/Button'
import Dialog from '@mui/material/Dialog'
import DialogActions from '@mui/material/DialogActions'
import DialogContent from '@mui/material/DialogContent'
import DialogTitle from '@mui/material/DialogTitle'
import InputAdornment from '@mui/material/InputAdornment'
import MenuItem from '@mui/material/MenuItem'
import Stack from '@mui/material/Stack'
import TextField from '@mui/material/TextField'
import Typography from '@mui/material/Typography'
import type { Client, InvoiceStatus } from '../data'
import { parseStatus, statusLabels, statusOrder } from '../lib/format'

export interface InvoiceDraft {
  clientId: string
  amount: number
  dueDate: string
  status: InvoiceStatus
}

interface FormValues {
  clientId: string
  amount: string
  dueDate: string
  status: InvoiceStatus
}

type FormErrors = Partial<Record<keyof FormValues, string>>

const INITIAL_VALUES: FormValues = { clientId: '', amount: '', dueDate: '', status: 'draft' }

function normalizeAmount(text: string): string {
  return text.trim().replace(/[$,\s]/g, '')
}

function validate(values: FormValues, clients: Client[]): FormErrors {
  const errors: FormErrors = {}
  if (!clients.some((c) => c.id === values.clientId)) errors.clientId = 'Choose a client.'

  const amountText = normalizeAmount(values.amount)
  if (!amountText) errors.amount = 'Enter an amount.'
  else if (!/^\d*\.?\d+$|^\d+\.$/.test(amountText)) errors.amount = 'Amount must be a number.'
  else if (!(Number(amountText) > 0)) errors.amount = 'Amount must be greater than 0.'
  else if (/\.\d{3,}$/.test(amountText)) errors.amount = 'Use at most 2 decimal places.'

  if (!values.dueDate) errors.dueDate = 'Choose a due date.'
  else if (!/^\d{4}-\d{2}-\d{2}$/.test(values.dueDate)) errors.dueDate = 'Use a valid date.'
  return errors
}

interface InvoiceDialogProps {
  open: boolean
  clients: Client[]
  onClose: () => void
  onSubmit: (draft: InvoiceDraft) => void
  /** Called after the close transition so focus can return to the trigger. */
  onExited: () => void
}

export function InvoiceDialog(props: InvoiceDialogProps) {
  const { open, onClose, onExited } = props
  const titleId = useId()

  return (
    <Dialog
      open={open}
      onClose={onClose}
      aria-labelledby={titleId}
      fullWidth
      maxWidth="sm"
      disableRestoreFocus
      slotProps={{ transition: { onExited } }}
    >
      {/* Dialog unmounts its children after closing, so each opening starts from fresh values. */}
      <InvoiceForm {...props} titleId={titleId} />
    </Dialog>
  )
}

function InvoiceForm({ clients, onClose, onSubmit, titleId }: InvoiceDialogProps & { titleId: string }) {
  const formId = useId()
  const formRef = useRef<HTMLFormElement>(null)
  const [values, setValues] = useState<FormValues>(INITIAL_VALUES)
  const [submitted, setSubmitted] = useState(false)
  const errors = submitted ? validate(values, clients) : {}

  const set = <K extends keyof FormValues>(key: K, value: FormValues[K]) =>
    setValues((prev) => ({ ...prev, [key]: value }))

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    setSubmitted(true)
    const found = validate(values, clients)
    if (Object.keys(found).length > 0) {
      // Wait for the error state to render, then move focus to the first invalid field.
      requestAnimationFrame(() => {
        formRef.current?.querySelector<HTMLElement>('[aria-invalid="true"]')?.focus()
      })
      return
    }
    onSubmit({
      clientId: values.clientId,
      amount: Math.round(Number(normalizeAmount(values.amount)) * 100) / 100,
      dueDate: values.dueDate,
      status: values.status
    })
  }

  return (
    <>
      <DialogTitle id={titleId}>New invoice</DialogTitle>
      <DialogContent dividers>
        <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
          Fields marked with an asterisk (*) are required.
        </Typography>
        <form id={formId} ref={formRef} noValidate onSubmit={handleSubmit}>
          <Stack spacing={2.5}>
            <TextField
              id={`${formId}-client`}
              select
              label="Client"
              value={values.clientId}
              onChange={(e) => set('clientId', e.target.value)}
              required
              fullWidth
              autoFocus
              error={Boolean(errors.clientId)}
              helperText={errors.clientId}
            >
              {clients.map((c) => (
                <MenuItem key={c.id} value={c.id}>
                  {c.name}
                </MenuItem>
              ))}
            </TextField>
            <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2.5}>
              <TextField
                id={`${formId}-amount`}
                label="Amount"
                value={values.amount}
                onChange={(e) => set('amount', e.target.value)}
                required
                fullWidth
                error={Boolean(errors.amount)}
                helperText={errors.amount ?? 'US dollars, greater than 0'}
                slotProps={{
                  htmlInput: { inputMode: 'decimal', autoComplete: 'off' },
                  input: { startAdornment: <InputAdornment position="start">$</InputAdornment> }
                }}
              />
              <TextField
                id={`${formId}-due`}
                type="date"
                label="Due date"
                value={values.dueDate}
                onChange={(e) => set('dueDate', e.target.value)}
                required
                fullWidth
                error={Boolean(errors.dueDate)}
                helperText={errors.dueDate}
                slotProps={{ inputLabel: { shrink: true } }}
              />
            </Stack>
            <TextField
              id={`${formId}-status`}
              select
              label="Status"
              value={values.status}
              onChange={(e) => {
                const next = parseStatus(e.target.value)
                if (next) set('status', next)
              }}
              fullWidth
            >
              {statusOrder.map((s) => (
                <MenuItem key={s} value={s}>
                  {statusLabels[s]}
                </MenuItem>
              ))}
            </TextField>
          </Stack>
        </form>
      </DialogContent>
      <DialogActions sx={{ px: 3, py: 2 }}>
        <Button onClick={onClose} color="inherit">
          Cancel
        </Button>
        <Button type="submit" form={formId} variant="contained">
          Create invoice
        </Button>
      </DialogActions>
    </>
  )
}
