import { useState, type FormEvent } from 'react'
import {
  Button,
  Dialog,
  DialogBody,
  DialogClose,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  Field,
  FieldError,
  Input,
  Label,
  Select,
  Textarea
} from '@santi020k/lumen-react'
import { accessOptions, isAccess, type Access } from './teamTypes'

export interface InviteInput {
  email: string
  access: Access
  message: string
}

interface Props {
  open: boolean
  existingEmails: string[]
  onOpenChange: (open: boolean) => void
  onSend: (input: InviteInput) => void
}

const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

function InviteForm({ existingEmails, onSend }: Pick<Props, 'existingEmails' | 'onSend'>) {
  const [email, setEmail] = useState('')
  const [access, setAccess] = useState<Access>('viewer')
  const [message, setMessage] = useState('')
  const [error, setError] = useState<string | undefined>()

  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    const value = email.trim()
    let next: string | undefined

    if (!value) next = 'Enter an email address.'
    else if (!emailPattern.test(value)) next = 'Enter a valid email address, like name@example.com.'
    else if (existingEmails.includes(value.toLowerCase())) next = 'This person has already been invited.'

    setError(next)

    if (next) return

    onSend({ email: value, access, message: message.trim() })
  }

  return (
    <form id="invite-form" noValidate onSubmit={submit} className="form-stack">
      <Field invalid={Boolean(error)}>
        <Label htmlFor="inv-email">Email</Label>
        <Input
          id="inv-email"
          type="email"
          value={email}
          required
          autoComplete="email"
          aria-invalid={Boolean(error)}
          aria-describedby={error ? 'inv-email-error' : undefined}
          onChange={e => setEmail(e.currentTarget.value)}
        />
        {error && <FieldError id="inv-email-error" message={error} />}
      </Field>
      <Field>
        <Label htmlFor="inv-access">Access level</Label>
        <Select
          id="inv-access"
          value={access}
          options={accessOptions}
          onChange={e => {
            const v = e.currentTarget.value

            if (isAccess(v)) setAccess(v)
          }}
        />
      </Field>
      <Field>
        <Label htmlFor="inv-message">Message (optional)</Label>
        <Textarea id="inv-message" rows={4} value={message} onChange={e => setMessage(e.currentTarget.value)} />
      </Field>
    </form>
  )
}

export function InviteDialog({ open, existingEmails, onOpenChange, onSend }: Props) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange} aria-labelledby="invite-dialog-title">
      <DialogHeader>
        <DialogTitle id="invite-dialog-title">Invite member</DialogTitle>
      </DialogHeader>
      <DialogBody>{open && <InviteForm existingEmails={existingEmails} onSend={onSend} />}</DialogBody>
      <DialogFooter>
        <DialogClose variant="outline">Cancel</DialogClose>
        <Button type="submit" form="invite-form">Send invitation</Button>
      </DialogFooter>
    </Dialog>
  )
}
