import { ActionIcon, Menu } from '@mantine/core'
import { useRef } from 'react'
import { IconDots, IconKey, IconTrash } from '../../icons'
import type { TeamMember } from '../../types'

export interface MemberActions {
  onChangeAccess: (member: TeamMember, trigger: HTMLElement | null) => void
  onRemove: (member: TeamMember, trigger: HTMLElement | null) => void
}

interface MemberActionsMenuProps extends MemberActions {
  member: TeamMember
}

export function MemberActionsMenu({ member, onChangeAccess, onRemove }: MemberActionsMenuProps) {
  // The dialogs return focus here when they close, so the user lands back on this row.
  const triggerRef = useRef<HTMLButtonElement>(null)

  return (
    <Menu position="bottom-end" shadow="md" width={180}>
      <Menu.Target>
        <ActionIcon ref={triggerRef} variant="default" size="lg" aria-label={`Actions for ${member.name}`}>
          <IconDots />
        </ActionIcon>
      </Menu.Target>
      <Menu.Dropdown>
        <Menu.Item leftSection={<IconKey size={16} />} onClick={() => onChangeAccess(member, triggerRef.current)}>
          Change access
        </Menu.Item>
        <Menu.Item color="red" leftSection={<IconTrash size={16} />} onClick={() => onRemove(member, triggerRef.current)}>
          Remove
        </Menu.Item>
      </Menu.Dropdown>
    </Menu>
  )
}
