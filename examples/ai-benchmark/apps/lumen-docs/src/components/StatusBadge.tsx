import { Badge, type BadgeProps } from '@santi020k/lumen-react'
import type { ProjectStatus } from '../data'
import { statusLabels } from '../lib/format'

const statusVariants: Record<ProjectStatus, NonNullable<BadgeProps['variant']>> = {
  active: 'default',
  'at-risk': 'warning',
  done: 'success',
  planning: 'outline'
}

export function StatusBadge({ status }: { status: ProjectStatus }) {
  return <Badge variant={statusVariants[status]}>{statusLabels[status]}</Badge>
}
