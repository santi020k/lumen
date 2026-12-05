import type { Member } from '../data'

const TONES = 6

function toneFor(id: string): number {
  let hash = 0
  for (const char of id) hash = (hash * 31 + char.charCodeAt(0)) >>> 0
  return hash % TONES
}

interface AvatarProps {
  member: Member | undefined
  size?: 'sm' | 'md'
}

/** Decorative initials avatar; the member's name is always rendered alongside it. */
export function Avatar({ member, size = 'md' }: AvatarProps) {
  const initials = member?.initials ?? '?'
  const tone = member ? toneFor(member.id) : 0
  return (
    <span className={`avatar avatar--${size} avatar--tone-${tone}`} aria-hidden="true">
      {initials}
    </span>
  )
}
