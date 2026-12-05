import { Button, Group, Modal, Text } from '@mantine/core'
import type { TeamMember } from '../../types'

interface RemoveMemberDialogProps {
  member: TeamMember | null
  opened: boolean
  onConfirm: () => void
  onClose: () => void
  onExitTransitionEnd: () => void
}

export function RemoveMemberDialog({ member, opened, onConfirm, onClose, onExitTransitionEnd }: RemoveMemberDialogProps) {
  const pending = member?.status === 'pending'
  return (
    <Modal
      opened={opened}
      onClose={onClose}
      onExitTransitionEnd={onExitTransitionEnd}
      title="Remove member"
      returnFocus={false}
      closeButtonProps={{ 'aria-label': 'Close dialog' }}
      centered
    >
      <Text size="sm">
        Remove <strong>{member?.name}</strong> from the team?{' '}
        {pending
          ? 'Their invitation stops working.'
          : 'They lose access to the workspace and its projects.'}
      </Text>
      <Group justify="flex-end" gap="sm" mt="lg">
        <Button variant="default" onClick={onClose} data-autofocus>
          Cancel
        </Button>
        <Button color="red" onClick={onConfirm}>
          Remove member
        </Button>
      </Group>
    </Modal>
  )
}
