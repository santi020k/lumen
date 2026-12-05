import { useId, useRef, useState } from 'react'
import type { FormEvent } from 'react'
import Button from '@mui/material/Button'
import Dialog from '@mui/material/Dialog'
import DialogActions from '@mui/material/DialogActions'
import DialogContent from '@mui/material/DialogContent'
import DialogTitle from '@mui/material/DialogTitle'
import FormControl from '@mui/material/FormControl'
import FormControlLabel from '@mui/material/FormControlLabel'
import FormLabel from '@mui/material/FormLabel'
import Radio from '@mui/material/Radio'
import RadioGroup from '@mui/material/RadioGroup'
import Stack from '@mui/material/Stack'
import TextField from '@mui/material/TextField'
import Typography from '@mui/material/Typography'
import { EMAIL_PATTERN, accessDescriptions, accessLabels, accessOrder, isAccessLevel } from '../lib/team'
import type { AccessLevel, TeamMember } from '../lib/team'

export interface InviteDraft {
  email: string
  access: AccessLevel
  message: string
}

interface AccessLevelFieldProps {
  value: AccessLevel
  onChange: (value: AccessLevel) => void
  /** Move focus to the selected option when the field mounts. */
  autoFocus?: boolean
}

function AccessLevelField({ value, onChange, autoFocus = false }: AccessLevelFieldProps) {
  const id = useId()
  return (
    <FormControl component="fieldset">
      <FormLabel component="legend" id={`${id}-label`} sx={{ mb: 0.5 }}>
        Access level
      </FormLabel>
      <RadioGroup
        aria-labelledby={`${id}-label`}
        name={`${id}-access`}
        value={value}
        onChange={(_e, next) => {
          if (isAccessLevel(next)) onChange(next)
        }}
      >
        {accessOrder.map((level) => (
          <FormControlLabel
            key={level}
            value={level}
            sx={{ alignItems: 'flex-start', mb: 1 }}
            control={
              <Radio
                sx={{ mt: -1 }}
                slotProps={{ input: { autoFocus: autoFocus && level === value } }}
              />
            }
            label={
              <>
                <Typography component="span" sx={{ display: 'block', fontWeight: 500 }}>
                  {accessLabels[level]}
                </Typography>
                <Typography component="span" variant="body2" color="text.secondary" sx={{ display: 'block' }}>
                  {accessDescriptions[level]}
                </Typography>
              </>
            }
          />
        ))}
      </RadioGroup>
    </FormControl>
  )
}

interface InviteMemberDialogProps {
  open: boolean
  /** Lower-cased emails already on the team, to prevent duplicate invitations. */
  existingEmails: string[]
  onClose: () => void
  onSubmit: (draft: InviteDraft) => void
  /** Called after the close transition so focus can return to the trigger. */
  onExited: () => void
}

export function InviteMemberDialog(props: InviteMemberDialogProps) {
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
      <InviteForm {...props} titleId={titleId} />
    </Dialog>
  )
}

function validateEmail(email: string, existingEmails: string[]): string | undefined {
  const value = email.trim()
  if (!value) return 'Enter an email address.'
  if (!EMAIL_PATTERN.test(value)) return 'Enter an email address like name@example.com.'
  if (existingEmails.includes(value.toLowerCase())) return 'This person has already been invited.'
  return undefined
}

function InviteForm({ existingEmails, onClose, onSubmit, titleId }: InviteMemberDialogProps & { titleId: string }) {
  const formId = useId()
  const formRef = useRef<HTMLFormElement>(null)
  const [values, setValues] = useState<InviteDraft>({ email: '', access: 'viewer', message: '' })
  const [submitted, setSubmitted] = useState(false)
  const emailError = submitted ? validateEmail(values.email, existingEmails) : undefined

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    setSubmitted(true)
    if (validateEmail(values.email, existingEmails)) {
      // Wait for the error state to render, then move focus to the invalid field.
      requestAnimationFrame(() => {
        formRef.current?.querySelector<HTMLElement>('[aria-invalid="true"]')?.focus()
      })
      return
    }
    onSubmit({ email: values.email.trim(), access: values.access, message: values.message.trim() })
  }

  return (
    <>
      <DialogTitle id={titleId}>Invite member</DialogTitle>
      <DialogContent dividers>
        <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
          Fields marked with an asterisk (*) are required.
        </Typography>
        <form id={formId} ref={formRef} noValidate onSubmit={handleSubmit}>
          <Stack spacing={2.5}>
            <TextField
              id={`${formId}-email`}
              type="email"
              label="Email"
              value={values.email}
              onChange={(e) => setValues((v) => ({ ...v, email: e.target.value }))}
              required
              fullWidth
              autoFocus
              autoComplete="off"
              error={Boolean(emailError)}
              helperText={emailError ?? 'We’ll send the invitation to this address.'}
            />
            <AccessLevelField value={values.access} onChange={(access) => setValues((v) => ({ ...v, access }))} />
            <TextField
              id={`${formId}-message`}
              label="Message"
              value={values.message}
              onChange={(e) => setValues((v) => ({ ...v, message: e.target.value }))}
              multiline
              minRows={3}
              maxRows={8}
              fullWidth
              helperText="Optional. Included in the invitation email."
            />
          </Stack>
        </form>
      </DialogContent>
      <DialogActions sx={{ px: 3, py: 2 }}>
        <Button onClick={onClose} color="inherit">
          Cancel
        </Button>
        <Button type="submit" form={formId} variant="contained">
          Send invitation
        </Button>
      </DialogActions>
    </>
  )
}

interface ChangeAccessDialogProps {
  open: boolean
  member: TeamMember | null
  onClose: () => void
  onSubmit: (access: AccessLevel) => void
  onExited: () => void
}

export function ChangeAccessDialog(props: ChangeAccessDialogProps) {
  const { open, onClose, onExited } = props
  const titleId = useId()
  const descId = useId()

  return (
    <Dialog
      open={open}
      onClose={onClose}
      aria-labelledby={titleId}
      aria-describedby={descId}
      fullWidth
      maxWidth="xs"
      disableRestoreFocus
      slotProps={{ transition: { onExited } }}
    >
      <ChangeAccessForm {...props} titleId={titleId} descId={descId} />
    </Dialog>
  )
}

function ChangeAccessForm({
  member,
  onClose,
  onSubmit,
  titleId,
  descId
}: ChangeAccessDialogProps & { titleId: string; descId: string }) {
  const formId = useId()
  const [access, setAccess] = useState<AccessLevel>(member?.access ?? 'viewer')

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    onSubmit(access)
  }

  return (
    <>
      <DialogTitle id={titleId}>Change access</DialogTitle>
      <DialogContent dividers>
        <Typography id={descId} variant="body2" color="text.secondary" sx={{ mb: 2, overflowWrap: 'anywhere' }}>
          Choose what {member?.name ?? 'this member'} can do in Fieldnote.
        </Typography>
        <form id={formId} noValidate onSubmit={handleSubmit}>
          <AccessLevelField value={access} onChange={setAccess} autoFocus />
        </form>
      </DialogContent>
      <DialogActions sx={{ px: 3, py: 2 }}>
        <Button onClick={onClose} color="inherit">
          Cancel
        </Button>
        <Button type="submit" form={formId} variant="contained">
          Save access
        </Button>
      </DialogActions>
    </>
  )
}
