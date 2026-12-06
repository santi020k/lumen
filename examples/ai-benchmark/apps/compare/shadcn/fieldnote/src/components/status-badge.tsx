import type { ComponentProps } from 'react'

import { Badge } from '@/components/ui/badge'
import type { ProjectStatus } from '@/data'
import { statusLabels } from '@/lib/projects'

const statusVariants: Record<ProjectStatus, ComponentProps<typeof Badge>['variant']> = {
  planning: 'outline',
  active: 'default',
  'at-risk': 'destructive',
  done: 'secondary'
}

export function StatusBadge({ status }: { status: ProjectStatus }) {
  return <Badge variant={statusVariants[status]}>{statusLabels[status]}</Badge>
}
