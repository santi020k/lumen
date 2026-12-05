import { useRef } from 'react'
import { ActionIcon, Menu } from '@mantine/core'
import type { Project } from '../data'
import { DotsIcon, PencilIcon, TrashIcon } from '../icons'

interface ProjectMenuProps {
  project: Project
  onEdit: (project: Project, trigger: HTMLElement | null) => void
  onDelete: (project: Project, trigger: HTMLElement | null) => void
}

export function ProjectMenu({ project, onEdit, onDelete }: ProjectMenuProps) {
  const triggerRef = useRef<HTMLButtonElement>(null)

  return (
    <Menu position="bottom-end" shadow="md" width={160} withinPortal>
      <Menu.Target>
        <ActionIcon ref={triggerRef} variant="default" size="lg" aria-label={`Actions for ${project.name}`}>
          <DotsIcon />
        </ActionIcon>
      </Menu.Target>
      <Menu.Dropdown>
        <Menu.Item leftSection={<PencilIcon size={16} />} onClick={() => onEdit(project, triggerRef.current)}>
          Edit
        </Menu.Item>
        <Menu.Item
          color="red.8"
          leftSection={<TrashIcon size={16} />}
          onClick={() => onDelete(project, triggerRef.current)}
        >
          Delete
        </Menu.Item>
      </Menu.Dropdown>
    </Menu>
  )
}
