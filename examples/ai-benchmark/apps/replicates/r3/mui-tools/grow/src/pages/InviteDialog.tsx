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

export type AccessLevel = 'Admin' | 'Editor' | 'Viewer'
export const accessLevels: AccessLevel[] = ['Admin', 'Editor', 'Viewer']

export function isAccessLevel(value: string): value is AccessLevel {
  return value === 'Admin' || value === 'Editor' || value === 'Viewer'
}

export interface InviteValues {
  email: string
  access: AccessLevel
  message: string
}

const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

function validateEmail(email: string): string | undefined {
  if (!email.trim()) return 'Enter an email address.'
  if (!emailPattern.test(email.trim())) return 'Enter a valid email address, like name@company.com.'

  return undefined
}

interface Props {
  open: boolean
  onClose: () => void
  onExited: () => void
  onSubmit: (values: InviteValues) => void
}

/** Mount with a fresh `key` each time it opens so the form starts empty. */
export function InviteDialog({ open, onClose, onExited, onSubmit }: Props) {
  const [email, setEmail] = useState('')
  const [access, setAccess] = useState<AccessLevel>('Viewer')
  const [message, setMessage] = useState('')
  const [touched, setTouched] = useState(false)
  const emailRef = useRef<HTMLInputElement>(null)

  const error = validateEmail(email)
  const shownError = touched ? error : undefined

  const handleSubmit = (event: SyntheticEvent) => {
    event.preventDefault()
    setTouched(true)

    if (error) return emailRef.current?.focus()

    onSubmit({ email: email.trim(), access, message: message.trim() })
  }

  return (
    <Dialog
      open={open}
      onClose={onClose}
      fullWidth
      maxWidth="sm"
      aria-labelledby="invite-dialog-title"
      slotProps={{ transition: { onExited } }}
    >
      <Box
        component="form"
        noValidate
        onSubmit={handleSubmit}
        sx={{ display: 'flex', flexDirection: 'column', minHeight: 0, overflowY: 'auto' }}
      >
        <DialogTitle id="invite-dialog-title">Invite member</DialogTitle>
        <DialogContent>
          <Stack spacing={2.5} sx={{ pt: 1 }}>
            <TextField
              label="Email"
              type="email"
              required
              autoFocus
              fullWidth
              autoComplete="email"
              value={email}
              onChange={e => setEmail(e.target.value)}
              onBlur={() => setTouched(true)}
              error={Boolean(shownError)}
              helperText={shownError}
              inputRef={emailRef}
            />
            <TextField
              select
              label="Access level"
              fullWidth
              value={access}
              onChange={e => {
                if (isAccessLevel(e.target.value)) setAccess(e.target.value)
              }}
            >
              {accessLevels.map(level => (
                <MenuItem key={level} value={level}>
                  {level}
                </MenuItem>
              ))}
            </TextField>
            <TextField
              label="Message (optional)"
              multiline
              minRows={3}
              fullWidth
              value={message}
              onChange={e => setMessage(e.target.value)}
            />
          </Stack>
        </DialogContent>
        <DialogActions sx={{ px: 3, pb: 2 }}>
          <Button onClick={onClose}>Cancel</Button>
          <Button type="submit" variant="contained">
            Send invitation
          </Button>
        </DialogActions>
      </Box>
    </Dialog>
  )
}
