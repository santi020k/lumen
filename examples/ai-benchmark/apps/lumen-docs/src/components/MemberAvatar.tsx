import { Avatar } from '@santi020k/lumen-react'
import type { Member } from '../data'

interface MemberAvatarProps {
  member: Member | undefined
  /** Hide from assistive technology when the member name is already visible beside it. */
  decorative?: boolean
}

export function MemberAvatar({ decorative = true, member }: MemberAvatarProps) {
  const initials = member?.initials ?? '?'

  return (
    <Avatar
      aria-hidden={decorative ? true : undefined}
      aria-label={decorative ? undefined : (member?.name ?? 'Unassigned')}
      className="member-avatar"
      fallback={initials}
      role={decorative ? undefined : 'img'}
    />
  )
}
