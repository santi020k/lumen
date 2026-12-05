import { Avatar } from 'antd'
import type { Member } from '../data'
import { avatarColor } from '../utils'

interface MemberAvatarProps {
  member: Member | undefined
  size?: 'small' | 'medium' | 'large'
}

/** Initials avatar. Decorative: the member's name is always rendered next to it. */
export function MemberAvatar({ member, size = 'medium' }: MemberAvatarProps) {
  return (
    <Avatar
      size={size}
      aria-hidden="true"
      style={{ backgroundColor: avatarColor(member), color: '#ffffff', flex: 'none' }}
    >
      {member?.initials ?? '?'}
    </Avatar>
  )
}
