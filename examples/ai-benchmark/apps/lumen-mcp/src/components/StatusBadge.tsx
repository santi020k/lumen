import { Badge, type BadgeProps } from '@santi020k/lumen-react'
import type { ProjectStatus } from '../data'
import { statusLabels } from '../lib/format'

const variants: Record<ProjectStatus, NonNullable<BadgeProps['variant']>> = {
  planning: 'secondary',
  active: 'default',
  'at-risk': 'warning',
  done: 'success'
}

export function StatusBadge({ status }: { status: ProjectStatus }) {
  return <Badge variant={variants[status]}>{statusLabels[status]}</Badge>
}
