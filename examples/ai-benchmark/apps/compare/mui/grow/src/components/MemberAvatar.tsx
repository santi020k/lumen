import Avatar from '@mui/material/Avatar'
import { avatarColor } from '../utils'

interface MemberAvatarProps {
  member: { id: string; initials: string } | undefined
  size?: number
}

/** Decorative initials avatar; the member's name is always rendered next to it. */
export function MemberAvatar({ member, size = 28 }: MemberAvatarProps) {
  return (
    <Avatar
      aria-hidden="true"
      sx={{
        width: size,
        height: size,
        fontSize: size >= 36 ? '0.875rem' : '0.75rem',
        fontWeight: 600,
        bgcolor: avatarColor(member?.id ?? ''),
        color: '#fff'
      }}
    >
      {member?.initials ?? '?'}
    </Avatar>
  )
}
