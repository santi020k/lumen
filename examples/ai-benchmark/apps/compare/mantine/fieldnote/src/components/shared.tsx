import { Avatar, type AvatarProps, Badge, Progress } from '@mantine/core'
import type { Member, ProjectStatus } from '../data'
import { STATUS_COLORS, STATUS_LABELS } from '../lib/format'

export function StatusBadge({ status }: { status: ProjectStatus }) {
  return (
    <Badge variant="dot" color={STATUS_COLORS[status]} size="sm">
      {STATUS_LABELS[status]}
    </Badge>
  )
}

// Shades chosen so the white initials keep at least 4.5:1 contrast.
const AVATAR_COLORS = ['indigo.8', 'violet.8', 'grape.8', 'pink.8', 'cyan.9', 'teal.9']

function avatarColor(memberId: string): string {
  let hash = 0
  for (const char of memberId) hash = (hash * 31 + char.charCodeAt(0)) % 997
  return AVATAR_COLORS[hash % AVATAR_COLORS.length] ?? 'indigo.8'
}

interface MemberAvatarProps extends Omit<AvatarProps, 'color' | 'variant' | 'children'> {
  member: Member | undefined
}

export function MemberAvatar({ member, ...others }: MemberAvatarProps) {
  return (
    <Avatar
      variant="filled"
      color={member ? avatarColor(member.id) : 'gray.7'}
      radius="xl"
      aria-hidden="true"
      {...others}
    >
      {member?.initials ?? '?'}
    </Avatar>
  )
}

interface ProjectProgressProps {
  value: number
  label: string
}

/** Progress bar whose `progressbar` element carries an accessible name. */
export function ProjectProgress({ value, label }: ProjectProgressProps) {
  return (
    <Progress.Root>
      <Progress.Section value={value} color="var(--fieldnote-progress-color)" aria-label={label} />
    </Progress.Root>
  )
}
