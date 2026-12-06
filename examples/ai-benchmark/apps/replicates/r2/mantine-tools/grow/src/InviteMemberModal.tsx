import { useState } from 'react'
import type { FormEvent } from 'react'
import { Button, Group, Modal, Stack, Textarea, TextInput } from '@mantine/core'
import { AccessField } from './AccessField'
import type { AccessLevel } from './teamTypes'

export interface InviteInput {
  email: string
  access: AccessLevel
  message: string
}

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

interface InviteFormProps {
  existingEmails: string[]
  onCancel: () => void
  onSend: (input: InviteInput) => void
}

function InviteForm({ existingEmails, onCancel, onSend }: InviteFormProps) {
  const [email, setEmail] = useState('')
  const [access, setAccess] = useState<AccessLevel>('Viewer')
  const [message, setMessage] = useState('')
  const [error, setError] = useState<string | undefined>()

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    const value = email.trim()
    let found: string | undefined
    if (!value) found = 'Enter an email address'
    else if (!EMAIL_PATTERN.test(value)) found = 'Enter a valid email address, like name@company.com'
    else if (existingEmails.includes(value.toLowerCase())) found = 'This person is already invited'
    setError(found)
    if (found) {
      document.getElementById('invite-email')?.focus()
      return
    }
    onSend({ email: value, access, message: message.trim() })
  }

  return (
    <form onSubmit={handleSubmit} noValidate>
      <Stack gap="md">
        <TextInput
          id="invite-email"
          data-autofocus
          type="email"
          label="Email"
          placeholder="name@company.com"
          withAsterisk
          value={email}
          onChange={event => {
            setEmail(event.currentTarget.value)
            setError(undefined)
          }}
          error={error}
        />
        <AccessField name="invite-access" value={access} onChange={setAccess} />
        <Textarea
          label="Message"
          placeholder="Add a short note to the invitation"
          autosize
          minRows={3}
          maxRows={6}
          value={message}
          onChange={event => setMessage(event.currentTarget.value)}
        />
        <Group justify="flex-end" mt="xs">
          <Button variant="default" onClick={onCancel}>
            Cancel
          </Button>
          <Button type="submit">Send invitation</Button>
        </Group>
      </Stack>
    </form>
  )
}

interface InviteMemberModalProps {
  opened: boolean
  existingEmails: string[]
  onClose: () => void
  onExited: () => void
  onSend: (input: InviteInput) => void
}

export function InviteMemberModal({ opened, existingEmails, onClose, onExited, onSend }: InviteMemberModalProps) {
  return (
    <Modal
      opened={opened}
      onClose={onClose}
      onExitTransitionEnd={onExited}
      title="Invite member"
      centered
      trapFocus
      closeOnEscape
      returnFocus
      closeButtonProps={{ 'aria-label': 'Close dialog' }}
    >
      <InviteForm existingEmails={existingEmails} onCancel={onClose} onSend={onSend} />
    </Modal>
  )
}
