import { useId, useState, type FormEvent, type RefObject } from 'react'
import { accessOptions, type AccessLevel } from '@/lib/team-meta'
import { emailPattern } from '@/lib/validation'
import { ChoiceGroup } from '@/components/choice-group'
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
import { Field, FieldDescription, FieldError, FieldGroup, FieldLabel, FieldSeparator } from '@/components/ui/field'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'

export interface InviteValues {
  email: string
  access: AccessLevel
  message: string
}

const messageMaxLength = 500

function validateEmail(email: string, takenEmails: ReadonlySet<string>): string | undefined {
  const value = email.trim()
  if (!value) return 'Enter an email address.'
  if (!emailPattern.test(value)) return 'Enter an email address like name@example.com.'
  if (takenEmails.has(value.toLowerCase())) return 'This person is already on the team or invited.'
  return undefined
}

interface InviteMemberDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  takenEmails: ReadonlySet<string>
  onSubmit: (values: InviteValues) => void
  returnFocusRef: RefObject<HTMLElement | null>
}

export function InviteMemberDialog({
  open,
  onOpenChange,
  takenEmails,
  onSubmit,
  returnFocusRef
}: InviteMemberDialogProps) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        finalFocus={returnFocusRef}
        className="max-h-[calc(100dvh-2rem)] overflow-y-auto sm:max-w-lg"
      >
        <DialogHeader>
          <DialogTitle>Invite member</DialogTitle>
          <DialogDescription>
            Send an invitation to join Fieldnote. Fields marked with * are required.
          </DialogDescription>
        </DialogHeader>
        <InviteForm takenEmails={takenEmails} onSubmit={onSubmit} />
      </DialogContent>
    </Dialog>
  )
}

interface InviteFormProps {
  takenEmails: ReadonlySet<string>
  onSubmit: (values: InviteValues) => void
}

function InviteForm({ takenEmails, onSubmit }: InviteFormProps) {
  const id = useId()
  const ids = {
    email: `${id}-email`,
    emailError: `${id}-email-error`,
    emailHint: `${id}-email-hint`,
    message: `${id}-message`,
    messageHint: `${id}-message-hint`
  }

  const [email, setEmail] = useState('')
  const [access, setAccess] = useState<AccessLevel>('viewer')
  const [message, setMessage] = useState('')
  const [submitted, setSubmitted] = useState(false)
  const emailError = submitted ? validateEmail(email, takenEmails) : undefined

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    setSubmitted(true)
    if (validateEmail(email, takenEmails)) {
      document.getElementById(ids.email)?.focus()
      return
    }
    onSubmit({ email: email.trim(), access, message: message.trim() })
  }

  return (
    <form noValidate onSubmit={handleSubmit} className="flex flex-col gap-6">
      <FieldGroup className="gap-4">
        <Field data-invalid={emailError ? true : undefined}>
          <FieldLabel htmlFor={ids.email}>Email *</FieldLabel>
          <Input
            id={ids.email}
            type="email"
            autoComplete="off"
            spellCheck={false}
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
            aria-invalid={emailError ? true : undefined}
            aria-describedby={emailError ? ids.emailError : ids.emailHint}
          />
          {emailError ? (
            <FieldError id={ids.emailError}>{emailError}</FieldError>
          ) : (
            <FieldDescription id={ids.emailHint}>We’ll send the invitation to this address.</FieldDescription>
          )}
        </Field>

        <FieldSeparator />

        <ChoiceGroup
          name={`${id}-access`}
          legend="Access level"
          description="What they can do once they join. You can change this later."
          options={accessOptions}
          value={access}
          onChange={setAccess}
          columns="grid gap-3"
        />

        <FieldSeparator />

        <Field>
          <FieldLabel htmlFor={ids.message}>Message</FieldLabel>
          <Textarea
            id={ids.message}
            rows={3}
            maxLength={messageMaxLength}
            value={message}
            onChange={(e) => setMessage(e.target.value)}
            aria-describedby={ids.messageHint}
          />
          <FieldDescription id={ids.messageHint}>
            Optional. Added to the invitation email, up to {messageMaxLength} characters.
          </FieldDescription>
        </Field>
      </FieldGroup>

      <DialogFooter>
        <DialogClose render={<Button type="button" variant="outline" />}>Cancel</DialogClose>
        <Button type="submit">Send invitation</Button>
      </DialogFooter>
    </form>
  )
}
