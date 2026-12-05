import type { ReactNode } from 'react'
import Avatar from '@mui/material/Avatar'
import Chip from '@mui/material/Chip'
import LinearProgress from '@mui/material/LinearProgress'
import Stack from '@mui/material/Stack'
import Typography from '@mui/material/Typography'
import type { Member, ProjectStatus } from '../data'
import { statusLabels } from '../lib/format'

type PaletteKey = 'primary' | 'secondary' | 'success' | 'info' | 'warning' | 'error'

const statusColors: Record<ProjectStatus, PaletteKey> = {
  planning: 'info',
  active: 'primary',
  'at-risk': 'warning',
  done: 'success'
}

export function StatusChip({ status }: { status: ProjectStatus }) {
  return <Chip size="small" color={statusColors[status]} label={statusLabels[status]} />
}

const avatarColors: PaletteKey[] = ['primary', 'secondary', 'success', 'info', 'warning', 'error']

function hashIndex(id: string): number {
  let sum = 0
  for (const ch of id) sum += ch.charCodeAt(0)
  return sum % avatarColors.length
}

interface MemberAvatarProps {
  member: Member | undefined
  size?: number
  /** Hide from assistive tech when the member's name is rendered alongside. */
  decorative?: boolean
}

export function MemberAvatar({ member, size = 32, decorative = true }: MemberAvatarProps) {
  const color = avatarColors[member ? hashIndex(member.id) : 0] ?? 'primary'
  return (
    <Avatar
      aria-hidden={decorative || undefined}
      aria-label={decorative ? undefined : (member?.name ?? 'Unknown member')}
      role={decorative ? undefined : 'img'}
      sx={{
        width: size,
        height: size,
        fontSize: size * 0.4,
        fontWeight: 600,
        bgcolor: `${color}.main`,
        color: `${color}.contrastText`
      }}
    >
      {member?.initials ?? '?'}
    </Avatar>
  )
}

interface ProgressBarProps {
  value: number
  label: string
  /** Optional color for the bar. */
  color?: 'primary' | 'secondary' | 'inherit'
  showValue?: boolean
}

export function ProgressBar({ value, label, color = 'primary', showValue = true }: ProgressBarProps) {
  const clamped = Math.max(0, Math.min(100, Math.round(value)))
  return (
    <Stack direction="row" spacing={1.5} sx={{ alignItems: 'center', minWidth: 0 }}>
      <LinearProgress
        variant="determinate"
        value={clamped}
        color={color}
        aria-label={label}
        sx={{ flex: 1, minWidth: 48 }}
      />
      {showValue && (
        <Typography
          variant="body2"
          component="span"
          aria-hidden
          sx={{ minWidth: '3.5ch', textAlign: 'right', fontVariantNumeric: 'tabular-nums' }}
        >
          {clamped}%
        </Typography>
      )}
    </Stack>
  )
}

interface SectionHeadingProps {
  id: string
  children: ReactNode
  action?: ReactNode
}

export function SectionHeading({ id, children, action }: SectionHeadingProps) {
  return (
    <Stack
      direction="row"
      spacing={1}
      sx={{ alignItems: 'center', justifyContent: 'space-between', mb: 1.5, minWidth: 0 }}
    >
      <Typography id={id} variant="h2" component="h2">
        {children}
      </Typography>
      {action}
    </Stack>
  )
}

interface PageHeaderProps {
  title: string
  description?: string
  actions?: ReactNode
}

export const PAGE_TITLE_ID = 'page-title'

export function PageHeader({ title, description, actions }: PageHeaderProps) {
  return (
    <Stack
      direction={{ xs: 'column', sm: 'row' }}
      spacing={2}
      sx={{ alignItems: { xs: 'stretch', sm: 'flex-end' }, justifyContent: 'space-between', mb: 3 }}
    >
      <div>
        <Typography
          id={PAGE_TITLE_ID}
          variant="h1"
          component="h1"
          tabIndex={-1}
          sx={{ '&:focus': { outline: 'none' } }}
        >
          {title}
        </Typography>
        {description && (
          <Typography variant="body2" color="text.secondary" sx={{ mt: 0.5 }}>
            {description}
          </Typography>
        )}
      </div>
      {actions}
    </Stack>
  )
}
