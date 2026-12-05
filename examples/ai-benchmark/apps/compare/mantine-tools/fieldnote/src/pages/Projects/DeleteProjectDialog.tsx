import { Button, Group, Modal, Text } from '@mantine/core'
import type { Project } from '../../data'

interface DeleteProjectDialogProps {
  project: Project | null
  opened: boolean
  onConfirm: () => void
  onClose: () => void
  onExitTransitionEnd: () => void
}

export function DeleteProjectDialog({ project, opened, onConfirm, onClose, onExitTransitionEnd }: DeleteProjectDialogProps) {
  return (
    <Modal
      opened={opened}
      onClose={onClose}
      onExitTransitionEnd={onExitTransitionEnd}
      title="Delete project"
      returnFocus={false}
      closeButtonProps={{ 'aria-label': 'Close dialog' }}
      centered
    >
      <Text size="sm">
        Delete <strong>{project?.name}</strong>? Its budget, progress and description are removed. This cannot be
        undone.
      </Text>
      <Group justify="flex-end" gap="sm" mt="lg">
        <Button variant="default" onClick={onClose} data-autofocus>
          Cancel
        </Button>
        <Button color="red" onClick={onConfirm}>
          Delete project
        </Button>
      </Group>
    </Modal>
  )
}
