import { type FormEvent, useId, useRef, useState } from 'react'

import { AccessLevelField } from '@/components/access-level-field'
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle
} from '@/components/ui/dialog'
import { Field, FieldDescription, FieldError, FieldGroup, FieldLabel } from '@/components/ui/field'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { type AccessLevel, emailPattern } from '@/lib/team'

export interface InviteInput {
  email: string
  access: AccessLevel
  message: string
}

interface InviteMemberDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  /** Emails already on the team (lowercase), used to block duplicate invitations. */
  existingEmails: ReadonlySet<string>
  onSubmit: (input: InviteInput) => void
  /** Element that receives focus when the dialog closes. */
  finalFocus: () => HTMLElement | null
}

export function InviteMemberDialog({ open, onOpenChange, existingEmails, onSubmit, finalFocus }: InviteMemberDialogProps) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent finalFocus={finalFocus} className="max-h-[calc(100svh-2rem)] overflow-y-auto sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>Invite member</DialogTitle>
          <DialogDescription>
            Send an invitation by email. They appear on the team as pending until they accept.
          </DialogDescription>
        </DialogHeader>
        <InviteForm existingEmails={existingEmails} onSubmit={onSubmit} />
      </DialogContent>
    </Dialog>
  )
}

function validateEmail(value: string, existingEmails: ReadonlySet<string>): string | undefined {
  const email = value.trim()

  if (!email) return 'Enter an email address.'
  if (!emailPattern.test(email)) return 'Enter an email address like name@example.com.'
  if (existingEmails.has(email.toLowerCase())) return 'This person is already on the team or invited.'

  return undefined
}

function InviteForm({
  existingEmails,
  onSubmit
}: {
  existingEmails: ReadonlySet<string>
  onSubmit: (input: InviteInput) => void
}) {
  const id = useId()
  const [email, setEmail] = useState('')
  const [access, setAccess] = useState<AccessLevel>('viewer')
  const [message, setMessage] = useState('')
  const [submitted, setSubmitted] = useState(false)
  const emailError = submitted ? validateEmail(email, existingEmails) : undefined
  const emailRef = useRef<HTMLInputElement>(null)

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setSubmitted(true)

    if (validateEmail(email, existingEmails)) {
      emailRef.current?.focus()

      return
    }

    onSubmit({ email: email.trim(), access, message: message.trim() })
  }

  return (
    <form noValidate onSubmit={handleSubmit} className="flex flex-col gap-4">
      <FieldGroup>
        <Field data-invalid={emailError ? true : undefined}>
          <FieldLabel htmlFor={`${id}-email`}>Email</FieldLabel>
          <Input
            ref={emailRef}
            id={`${id}-email`}
            type="email"
            autoComplete="off"
            spellCheck={false}
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            required
            aria-required="true"
            aria-invalid={emailError ? true : undefined}
            aria-describedby={emailError ? `${id}-email-error` : undefined}
          />
          {emailError && <FieldError id={`${id}-email-error`}>{emailError}</FieldError>}
        </Field>

        <AccessLevelField value={access} onValueChange={setAccess} />

        <Field>
          <FieldLabel htmlFor={`${id}-message`}>Message</FieldLabel>
          <Textarea
            id={`${id}-message`}
            value={message}
            onChange={(event) => setMessage(event.target.value)}
            rows={3}
            maxLength={500}
            aria-describedby={`${id}-message-hint`}
          />
          <FieldDescription id={`${id}-message-hint`}>Optional. Added to the invitation email.</FieldDescription>
        </Field>
      </FieldGroup>

      <DialogFooter>
        <DialogClose render={<Button variant="outline" type="button" />}>Cancel</DialogClose>
        <Button type="submit">Send invitation</Button>
      </DialogFooter>
    </form>
  )
}
