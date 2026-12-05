import Box from '@mui/material/Box'
import Button from '@mui/material/Button'
import Dialog from '@mui/material/Dialog'
import DialogActions from '@mui/material/DialogActions'
import DialogContent from '@mui/material/DialogContent'
import DialogTitle from '@mui/material/DialogTitle'
import IconButton from '@mui/material/IconButton'
import TextField from '@mui/material/TextField'
import useMediaQuery from '@mui/material/useMediaQuery'
import CloseRounded from '@mui/icons-material/CloseRounded'
import { useId, useRef, useState } from 'react'
import type { FormEvent } from 'react'
import type { AccessLevel } from '../team'
import { emailPattern } from '../utils'
import { AccessLevelField } from './AccessLevelField'

export interface InviteFormValues {
  email: string
  access: AccessLevel
  message: string
}

interface InviteMemberDialogProps {
  open: boolean
  /** Emails already on the team, used to prevent duplicate invitations. */
  existingEmails: string[]
  onClose: () => void
  onSubmit: (values: InviteFormValues) => void
  /** Element that receives focus after the dialog has fully closed. */
  returnFocusTo: () => HTMLElement | null
  /** Changes on every opening so the form remounts empty. */
  sessionKey: number
}

export function InviteMemberDialog(props: InviteMemberDialogProps) {
  const { open, onClose, returnFocusTo, sessionKey } = props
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
      disableRestoreFocus
      slotProps={{ transition: { onExited: () => returnFocusTo()?.focus() } }}
    >
      <InviteForm key={sessionKey} titleId={titleId} {...props} />
    </Dialog>
  )
}

function InviteForm({
  existingEmails,
  onClose,
  onSubmit,
  titleId
}: InviteMemberDialogProps & { titleId: string }) {
  const [email, setEmail] = useState('')
  const [access, setAccess] = useState<AccessLevel>('viewer')
  const [message, setMessage] = useState('')
  const [touched, setTouched] = useState(false)
  const [submitted, setSubmitted] = useState(false)
  const emailRef = useRef<HTMLInputElement | null>(null)

  const trimmed = email.trim()
  const emailError = !trimmed
    ? 'Enter an email address.'
    : !emailPattern.test(trimmed)
      ? 'Enter a valid email address, like name@example.com.'
      : existingEmails.some((e) => e.toLowerCase() === trimmed.toLowerCase())
        ? 'This person is already on the team.'
        : undefined
  const visibleEmailError = submitted || touched ? emailError : undefined

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    setSubmitted(true)
    if (emailError) {
      emailRef.current?.focus()
      return
    }
    onSubmit({ email: trimmed, access, message: message.trim() })
  }

  return (
    <Box
      component="form"
      noValidate
      onSubmit={handleSubmit}
      sx={{ display: 'flex', flexDirection: 'column', minHeight: 0, flex: '1 1 auto' }}
    >
      <DialogTitle id={titleId} sx={{ pr: 7 }}>
        Invite member
      </DialogTitle>
      <IconButton aria-label="Close dialog" onClick={onClose} sx={{ position: 'absolute', right: 8, top: 8 }}>
        <CloseRounded />
      </IconButton>
      <DialogContent dividers>
        <div className="form-grid">
          <TextField
            className="span-2"
            label="Email"
            type="email"
            required
            autoFocus
            autoComplete="off"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            onBlur={() => setTouched(true)}
            error={Boolean(visibleEmailError)}
            helperText={visibleEmailError ?? 'We’ll send the invitation to this address.'}
            inputRef={emailRef}
            slotProps={{ htmlInput: { maxLength: 254 } }}
          />
          <Box className="span-2" sx={{ mb: 2 }}>
            <AccessLevelField name="invite-access" value={access} onChange={setAccess} />
          </Box>
          <TextField
            className="span-2"
            label="Message (optional)"
            multiline
            minRows={3}
            maxRows={8}
            value={message}
            onChange={(e) => setMessage(e.target.value)}
            helperText={`${message.length}/500`}
            slotProps={{ htmlInput: { maxLength: 500 } }}
          />
        </div>
      </DialogContent>
      <DialogActions sx={{ px: 3, py: 2 }}>
        <Button onClick={onClose} color="inherit">
          Cancel
        </Button>
        <Button type="submit" variant="contained">
          Send invitation
        </Button>
      </DialogActions>
    </Box>
  )
}
