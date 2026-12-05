import { Button, Group, Modal, Stack, Text } from '@mantine/core'
import { useState, type FormEvent } from 'react'
import type { AccessLevel, TeamMember } from '../../types'
import { AccessLevelField } from './AccessLevelField'

interface ChangeAccessDialogProps {
  member: TeamMember | null
  opened: boolean
  onSave: (access: AccessLevel) => void
  onClose: () => void
  onExitTransitionEnd: () => void
}

export function ChangeAccessDialog({ member, opened, onSave, onClose, onExitTransitionEnd }: ChangeAccessDialogProps) {
  return (
    <Modal
      opened={opened}
      onClose={onClose}
      onExitTransitionEnd={onExitTransitionEnd}
      title="Change access"
      closeOnClickOutside={false}
      returnFocus={false}
      closeButtonProps={{ 'aria-label': 'Close dialog' }}
      centered
    >
      {member && <ChangeAccessForm key={member.id} member={member} onSave={onSave} onCancel={onClose} />}
    </Modal>
  )
}

interface ChangeAccessFormProps {
  member: TeamMember
  onSave: (access: AccessLevel) => void
  onCancel: () => void
}

function ChangeAccessForm({ member, onSave, onCancel }: ChangeAccessFormProps) {
  const [access, setAccess] = useState<AccessLevel>(member.access)

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    onSave(access)
  }

  return (
    <form onSubmit={handleSubmit} aria-label={`Change access for ${member.name}`}>
      <Stack gap="md">
        <Text size="sm">
          Choose what <strong>{member.name}</strong> can do in this workspace.
        </Text>
        <AccessLevelField value={access} onChange={setAccess} autoFocusChecked />
        <Group justify="flex-end" gap="sm" mt="xs">
          <Button variant="default" onClick={onCancel}>
            Cancel
          </Button>
          <Button type="submit">Save access</Button>
        </Group>
      </Stack>
    </form>
  )
}
