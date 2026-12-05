import { CheckIcon, CircleDashedIcon, PlayIcon, TriangleAlertIcon } from 'lucide-react'
import type { ComponentProps } from 'react'

import { Badge } from '@/components/ui/badge'
import type { ProjectStatus } from '@/data'
import { statusLabels } from '@/lib/format'

const statusVariant: Record<ProjectStatus, ComponentProps<typeof Badge>['variant']> = {
  planning: 'outline',
  active: 'default',
  'at-risk': 'destructive',
  done: 'secondary'
}

const statusIcon: Record<ProjectStatus, typeof CheckIcon> = {
  planning: CircleDashedIcon,
  active: PlayIcon,
  'at-risk': TriangleAlertIcon,
  done: CheckIcon
}

export function StatusBadge({ status }: { status: ProjectStatus }) {
  const Icon = statusIcon[status]
  return (
    <Badge variant={statusVariant[status]}>
      <Icon data-icon="inline-start" aria-hidden="true" />
      {statusLabels[status]}
    </Badge>
  )
}
