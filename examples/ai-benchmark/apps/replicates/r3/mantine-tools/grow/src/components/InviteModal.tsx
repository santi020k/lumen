import { useState } from 'react'
import type { FormEvent } from 'react'
import { Button, Group, Modal, Stack, TextInput, Textarea } from '@mantine/core'
import { AccessField } from './AccessField'
import { isValidEmail } from '../team'
import type { Access } from '../team'

export interface InviteValues {
  email: string
  access: Access
  message: string
}

interface InviteFormProps {
  existingEmails: string[]
  onSubmit: (values: InviteValues) => void
  onCancel: () => void
}

function InviteForm({ existingEmails, onSubmit, onCancel }: InviteFormProps) {
  const [email, setEmail] = useState('')
  const [access, setAccess] = useState<Access>('Viewer')
  const [message, setMessage] = useState('')
  const [error, setError] = useState<string | undefined>()

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    const value = email.trim()
    let next: string | undefined
    if (value === '') next = 'Enter an email address'
    else if (!isValidEmail(value)) next = 'Enter a valid email address, like name@example.com'
    else if (existingEmails.includes(value.toLowerCase())) next = 'This person has already been invited'
    setError(next)
    if (next) {
      document.getElementById('invite-email')?.focus()
      return
    }
    onSubmit({ email: value, access, message: message.trim() })
  }

  return (
    <form onSubmit={handleSubmit} noValidate>
      <Stack gap="md">
        <TextInput
          id="invite-email"
          type="email"
          label="Email"
          placeholder="name@example.com"
          withAsterisk
          data-autofocus
          autoComplete="off"
          value={email}
          onChange={(e) => setEmail(e.currentTarget.value)}
          error={error}
        />
        <AccessField value={access} onChange={setAccess} />
        <Textarea
          label="Message"
          placeholder="Add a personal note (optional)"
          autosize
          minRows={3}
          maxRows={6}
          value={message}
          onChange={(e) => setMessage(e.currentTarget.value)}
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

interface InviteModalProps extends Omit<InviteFormProps, 'onCancel'> {
  opened: boolean
  onClose: () => void
  onExitTransitionEnd: () => void
}

export function InviteModal({ opened, onClose, onExitTransitionEnd, ...form }: InviteModalProps) {
  return (
    <Modal
      opened={opened}
      onClose={onClose}
      onExitTransitionEnd={onExitTransitionEnd}
      title="Invite member"
      returnFocus={false}
      closeOnClickOutside={false}
      closeButtonProps={{ 'aria-label': 'Close dialog' }}
      centered
    >
      <InviteForm {...form} onCancel={onClose} />
    </Modal>
  )
}
