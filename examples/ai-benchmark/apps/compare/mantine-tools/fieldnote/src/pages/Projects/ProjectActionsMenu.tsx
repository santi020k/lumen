import { ActionIcon, Menu } from '@mantine/core'
import { useRef } from 'react'
import type { Project } from '../../data'
import { IconDots, IconPencil, IconTrash } from '../../icons'

export interface ProjectActions {
  onEdit: (project: Project, trigger: HTMLElement | null) => void
  onDelete: (project: Project, trigger: HTMLElement | null) => void
}

interface ProjectActionsMenuProps extends ProjectActions {
  project: Project
}

export function ProjectActionsMenu({ project, onEdit, onDelete }: ProjectActionsMenuProps) {
  // The dialogs return focus here when they close, so the user lands back on this row.
  const triggerRef = useRef<HTMLButtonElement>(null)

  return (
    <Menu position="bottom-end" shadow="md" width={160}>
      <Menu.Target>
        <ActionIcon ref={triggerRef} variant="default" size="lg" aria-label={`Actions for ${project.name}`}>
          <IconDots />
        </ActionIcon>
      </Menu.Target>
      <Menu.Dropdown>
        <Menu.Item leftSection={<IconPencil size={16} />} onClick={() => onEdit(project, triggerRef.current)}>
          Edit
        </Menu.Item>
        <Menu.Item
          color="red"
          leftSection={<IconTrash size={16} />}
          onClick={() => onDelete(project, triggerRef.current)}
        >
          Delete
        </Menu.Item>
      </Menu.Dropdown>
    </Menu>
  )
}
