import { useState } from 'react'
import type { FormEvent } from 'react'
import { Button, Group, Modal, Stack } from '@mantine/core'
import { AccessField } from './AccessField'
import type { Access, TeamMember } from '../team'

interface AccessFormProps {
  member: TeamMember
  onSubmit: (access: Access) => void
  onCancel: () => void
}

function AccessForm({ member, onSubmit, onCancel }: AccessFormProps) {
  const [access, setAccess] = useState<Access>(member.access)
  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    onSubmit(access)
  }
  return (
    <form onSubmit={handleSubmit}>
      <Stack gap="md">
        <AccessField value={access} onChange={setAccess} />
        <Group justify="flex-end" mt="xs">
          <Button variant="default" onClick={onCancel}>
            Cancel
          </Button>
          <Button type="submit">Save access</Button>
        </Group>
      </Stack>
    </form>
  )
}

interface AccessModalProps {
  opened: boolean
  member: TeamMember | null
  onClose: () => void
  onExitTransitionEnd: () => void
  onSubmit: (access: Access) => void
}

export function AccessModal({ opened, member, onClose, onExitTransitionEnd, onSubmit }: AccessModalProps) {
  return (
    <Modal
      opened={opened}
      onClose={onClose}
      onExitTransitionEnd={onExitTransitionEnd}
      title="Change access"
      returnFocus={false}
      closeOnClickOutside={false}
      closeButtonProps={{ 'aria-label': 'Close dialog' }}
      centered
    >
      {member && <AccessForm member={member} onSubmit={onSubmit} onCancel={onClose} />}
    </Modal>
  )
}
