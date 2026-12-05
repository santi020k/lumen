import { useState, type FormEvent } from 'react'
import {
  Button,
  Dialog,
  DialogBody,
  DialogClose,
  DialogFooter,
  DialogForm,
  DialogHeader,
  DialogTitle,
  Field,
  FieldError,
  Input,
  Label,
  RadioGroup,
  Textarea,
  useDialog
} from '@santi020k/lumen-react'
import { accessOptions, emailPattern, type AccessLevel, type TeamMember } from '../lib/team'

interface AccessChoicesProps {
  name: string
  value: AccessLevel
  autoFocusChecked?: boolean
  onChange: (value: AccessLevel) => void
}

function AccessChoices({ name, value, autoFocusChecked = false, onChange }: AccessChoicesProps) {
  return (
    <RadioGroup className="fn-span-2">
      <legend className="fn-legend">Access level</legend>
      {accessOptions.map(choice => (
        <label className="fn-choice" key={choice.value}>
          <input
            aria-describedby={`${name}-${choice.value}-description`}
            autoFocus={autoFocusChecked && value === choice.value}
            checked={value === choice.value}
            name={name}
            type="radio"
            value={choice.value}
            onChange={() => onChange(choice.value)}
          />
          <span className="fn-choice__text">
            <span className="fn-choice__label">{choice.label}</span>
            <span className="fn-choice__description" id={`${name}-${choice.value}-description`}>
              {choice.description}
            </span>
          </span>
        </label>
      ))}
    </RadioGroup>
  )
}

export interface InviteInput {
  email: string
  access: AccessLevel
  message: string
}

const inviteIds = {
  email: 'invite-email',
  message: 'invite-message'
} as const

interface InviteFormProps {
  existingEmails: string[]
  onSend: (input: InviteInput) => void
}

function InviteForm({ existingEmails, onSend }: InviteFormProps) {
  const [email, setEmail] = useState('')
  const [access, setAccess] = useState<AccessLevel>('viewer')
  const [message, setMessage] = useState('')
  const [touched, setTouched] = useState(false)
  const [submitted, setSubmitted] = useState(false)

  const trimmed = email.trim()
  const error = !trimmed
    ? 'Enter an email address.'
    : !emailPattern.test(trimmed)
      ? 'Enter an email address like name@example.com.'
      : existingEmails.includes(trimmed.toLocaleLowerCase())
        ? 'This person is already on the team or invited.'
        : undefined
  const emailError = submitted || touched ? error : undefined

  const handleSubmit = (event: FormEvent<HTMLFormElement>): void => {
    // The app owns validation and saving; DialogForm keeps its dialog layout.
    event.preventDefault()

    setSubmitted(true)

    if (error) {
      document.getElementById(inviteIds.email)?.focus()

      return
    }

    onSend({ access, email: trimmed, message: message.trim() })
  }

  return (
    <DialogForm aria-labelledby="invite-dialog-title" noValidate onSubmit={handleSubmit}>
      <DialogHeader>
        <DialogTitle id="invite-dialog-title">Invite member</DialogTitle>
        <p className="fn-dialog-lede">
          We’ll email an invitation. They appear as pending until they accept. Fields marked required must be filled
          in.
        </p>
      </DialogHeader>
      <DialogBody>
        <div className="fn-form-grid">
          <p aria-live="polite" className="fn-form-status" role="status">
            {submitted && error ? '1 field needs attention.' : ''}
          </p>

          <Field className="fn-span-2" invalid={Boolean(emailError)}>
            <Label htmlFor={inviteIds.email}>Email (required)</Label>
            <Input
              aria-describedby={emailError ? `${inviteIds.email}-error` : undefined}
              aria-invalid={emailError ? true : undefined}
              autoComplete="off"
              autoFocus
              id={inviteIds.email}
              name="email"
              required
              type="email"
              value={email}
              onBlur={() => setTouched(true)}
              onChange={event => setEmail(event.target.value)}
            />
            <FieldError id={`${inviteIds.email}-error`} message={emailError} />
          </Field>

          <AccessChoices name="invite-access" value={access} onChange={setAccess} />

          <Field className="fn-span-2">
            <Label htmlFor={inviteIds.message}>Message (optional)</Label>
            <Textarea
              id={inviteIds.message}
              name="message"
              rows={3}
              value={message}
              onChange={event => setMessage(event.target.value)}
            />
          </Field>
        </div>
      </DialogBody>
      <DialogFooter>
        <DialogClose variant="outline">Cancel</DialogClose>
        <Button type="submit">Send invitation</Button>
      </DialogFooter>
    </DialogForm>
  )
}

interface InviteDialogProps {
  existingEmails: string[]
  formKey: number
  open: boolean
  onOpenChange: (open: boolean) => void
  onSend: (input: InviteInput) => void
}

export function InviteDialog({ existingEmails, formKey, open, onOpenChange, onSend }: InviteDialogProps) {
  const dialog = useDialog({ onOpenChange, open })

  return (
    <Dialog {...dialog.dialogProps} aria-labelledby="invite-dialog-title" layout="responsive">
      {open && <InviteForm existingEmails={existingEmails} key={formKey} onSend={onSend} />}
    </Dialog>
  )
}

interface AccessFormProps {
  member: TeamMember
  onSave: (access: AccessLevel) => void
}

function AccessForm({ member, onSave }: AccessFormProps) {
  const [access, setAccess] = useState<AccessLevel>(member.access)

  const handleSubmit = (event: FormEvent<HTMLFormElement>): void => {
    event.preventDefault()

    onSave(access)
  }

  return (
    <DialogForm aria-labelledby="access-dialog-title" noValidate onSubmit={handleSubmit}>
      <DialogHeader>
        <DialogTitle id="access-dialog-title">Change access</DialogTitle>
        <p className="fn-dialog-lede">Choose what {member.name} can do in Fieldnote.</p>
      </DialogHeader>
      <DialogBody>
        <div className="fn-form-grid">
          <AccessChoices autoFocusChecked name="change-access" value={access} onChange={setAccess} />
        </div>
      </DialogBody>
      <DialogFooter>
        <DialogClose variant="outline">Cancel</DialogClose>
        <Button type="submit">Update access</Button>
      </DialogFooter>
    </DialogForm>
  )
}

interface AccessDialogProps {
  formKey: number
  member: TeamMember | null
  open: boolean
  onOpenChange: (open: boolean) => void
  onSave: (access: AccessLevel) => void
}

export function AccessDialog({ formKey, member, open, onOpenChange, onSave }: AccessDialogProps) {
  const dialog = useDialog({ onOpenChange, open })

  return (
    <Dialog {...dialog.dialogProps} aria-labelledby="access-dialog-title" layout="responsive">
      {open && member && <AccessForm key={formKey} member={member} onSave={onSave} />}
    </Dialog>
  )
}
