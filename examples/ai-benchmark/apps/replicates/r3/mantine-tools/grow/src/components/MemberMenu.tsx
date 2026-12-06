import { useRef } from 'react'
import { ActionIcon, Menu } from '@mantine/core'
import { DotsIcon, PencilIcon, TrashIcon } from '../icons'
import type { TeamMember } from '../team'

interface MemberMenuProps {
  member: TeamMember
  onChangeAccess: (member: TeamMember, trigger: HTMLElement | null) => void
  onRemove: (member: TeamMember, trigger: HTMLElement | null) => void
}

export function MemberMenu({ member, onChangeAccess, onRemove }: MemberMenuProps) {
  const triggerRef = useRef<HTMLButtonElement>(null)

  return (
    <Menu position="bottom-end" shadow="md" width={180} withinPortal>
      <Menu.Target>
        <ActionIcon ref={triggerRef} variant="default" size="lg" aria-label={`Actions for ${member.name}`}>
          <DotsIcon />
        </ActionIcon>
      </Menu.Target>
      <Menu.Dropdown>
        <Menu.Item leftSection={<PencilIcon size={16} />} onClick={() => onChangeAccess(member, triggerRef.current)}>
          Change access
        </Menu.Item>
        <Menu.Item color="red.8" leftSection={<TrashIcon size={16} />} onClick={() => onRemove(member, triggerRef.current)}>
          Remove
        </Menu.Item>
      </Menu.Dropdown>
    </Menu>
  )
}
