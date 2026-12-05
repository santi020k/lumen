import Box from '@mui/material/Box'
import Button from '@mui/material/Button'
import Dialog from '@mui/material/Dialog'
import DialogActions from '@mui/material/DialogActions'
import DialogContent from '@mui/material/DialogContent'
import DialogTitle from '@mui/material/DialogTitle'
import IconButton from '@mui/material/IconButton'
import InputAdornment from '@mui/material/InputAdornment'
import MenuItem from '@mui/material/MenuItem'
import TextField from '@mui/material/TextField'
import useMediaQuery from '@mui/material/useMediaQuery'
import CloseRounded from '@mui/icons-material/CloseRounded'
import { useId, useRef, useState } from 'react'
import type { FormEvent } from 'react'
import type { Client, InvoiceStatus } from '../data'
import { isInvoiceStatus, statusLabels, statusOrder } from '../utils'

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

type FieldName = 'clientId' | 'amount' | 'dueDate'
type FormErrors = Partial<Record<FieldName, string>>

interface InvoiceDialogProps {
  open: boolean
  clients: Client[]
  /** Number the new invoice will receive, shown for context. */
  nextNumber: string
  onClose: () => void
  onSubmit: (values: InvoiceFormValues) => void
  /** Changes on every opening so the form remounts with fresh values. */
  sessionKey: number
}

const initialState: FormState = { clientId: '', amount: '', dueDate: '', status: 'draft' }

function validate(values: FormState, clients: Client[]): FormErrors {
  const errors: FormErrors = {}
  if (!clients.some((c) => c.id === values.clientId)) errors.clientId = 'Choose a client.'

  const amount = Number(values.amount)
  if (values.amount.trim() === '') errors.amount = 'Enter an amount.'
  else if (!Number.isFinite(amount)) errors.amount = 'Amount must be a number.'
  else if (amount <= 0) errors.amount = 'Amount must be greater than 0.'

  if (!values.dueDate) errors.dueDate = 'Choose a due date.'
  else if (Number.isNaN(new Date(`${values.dueDate}T00:00:00Z`).getTime())) {
    errors.dueDate = 'Enter a valid date.'
  }
  return errors
}

const fieldOrder: FieldName[] = ['clientId', 'amount', 'dueDate']

/**
 * Modal form. MUI's Dialog traps focus inside, closes on Escape and, by default,
 * restores focus to the element that opened it once it closes.
 */
export function InvoiceDialog(props: InvoiceDialogProps) {
  const { open, onClose, sessionKey } = props
  const fullScreen = useMediaQuery('(max-width: 599.95px)', { noSsr: true })
  const titleId = useId()

  return (
    <Dialog
      open={open}
      onClose={onClose}
      fullWidth
      maxWidth="sm"
      fullScreen={fullScreen}
      aria-labelledby={titleId}
    >
      <InvoiceForm key={sessionKey} titleId={titleId} {...props} />
    </Dialog>
  )
}

function InvoiceForm({ clients, nextNumber, onClose, onSubmit, titleId }: InvoiceDialogProps & { titleId: string }) {
  const [values, setValues] = useState<FormState>(initialState)
  const [touched, setTouched] = useState<Partial<Record<FieldName, boolean>>>({})
  const [submitted, setSubmitted] = useState(false)
  const refs = useRef<Partial<Record<FieldName, HTMLElement | null>>>({})
  const errors = validate(values, clients)

  const visibleError = (field: FieldName): string | undefined =>
    submitted || touched[field] ? errors[field] : undefined

  const update = <K extends keyof FormState>(field: K, value: FormState[K]) => {
    setValues((prev) => ({ ...prev, [field]: value }))
  }

  const markTouched = (field: FieldName) => () => setTouched((prev) => ({ ...prev, [field]: true }))

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    setSubmitted(true)
    const firstInvalid = fieldOrder.find((field) => errors[field])
    if (firstInvalid) {
      refs.current[firstInvalid]?.focus()
      return
    }
    onSubmit({
      clientId: values.clientId,
      amount: Math.round(Number(values.amount) * 100) / 100,
      dueDate: values.dueDate,
      status: values.status
    })
  }

  const clientError = visibleError('clientId')
  const amountError = visibleError('amount')
  const dueError = visibleError('dueDate')

  return (
    <Box
      component="form"
      noValidate
      onSubmit={handleSubmit}
      sx={{ display: 'flex', flexDirection: 'column', minHeight: 0, flex: '1 1 auto' }}
    >
      <DialogTitle id={titleId} sx={{ pr: 7 }}>
        New invoice
      </DialogTitle>
      <IconButton aria-label="Close dialog" onClick={onClose} sx={{ position: 'absolute', right: 8, top: 8 }}>
        <CloseRounded />
      </IconButton>
      <DialogContent dividers>
        <div className="form-grid">
          <TextField
            select
            className="span-2"
            label="Client"
            required
            autoFocus
            value={values.clientId}
            onChange={(e) => update('clientId', e.target.value)}
            error={Boolean(clientError)}
            helperText={clientError ?? `Invoice ${nextNumber} will be issued today.`}
            inputRef={(el: HTMLInputElement | null) => {
              refs.current.clientId = el
            }}
            slotProps={{ select: { onClose: markTouched('clientId') } }}
          >
            {clients.map((c) => (
              <MenuItem key={c.id} value={c.id}>
                {c.name}
              </MenuItem>
            ))}
          </TextField>
          <TextField
            type="number"
            label="Amount"
            required
            value={values.amount}
            onChange={(e) => update('amount', e.target.value)}
            onBlur={markTouched('amount')}
            error={Boolean(amountError)}
            helperText={amountError ?? 'In US dollars, greater than 0.'}
            inputRef={(el: HTMLInputElement | null) => {
              refs.current.amount = el
            }}
            slotProps={{
              htmlInput: { min: 0.01, step: 0.01, inputMode: 'decimal' },
              input: { startAdornment: <InputAdornment position="start">$</InputAdornment> }
            }}
          />
          <TextField
            type="date"
            label="Due date"
            required
            value={values.dueDate}
            onChange={(e) => update('dueDate', e.target.value)}
            onBlur={markTouched('dueDate')}
            error={Boolean(dueError)}
            helperText={dueError ?? ' '}
            inputRef={(el: HTMLInputElement | null) => {
              refs.current.dueDate = el
            }}
            slotProps={{ inputLabel: { shrink: true } }}
          />
          <TextField
            select
            className="span-2"
            label="Status"
            value={values.status}
            onChange={(e) => {
              if (isInvoiceStatus(e.target.value)) update('status', e.target.value)
            }}
            helperText=" "
          >
            {statusOrder.map((s) => (
              <MenuItem key={s} value={s}>
                {statusLabels[s]}
              </MenuItem>
            ))}
          </TextField>
        </div>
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
  )
}
