import { Badge } from '@mantine/core'
import type { ProjectStatus } from '../data'
import { statusColors, statusLabels } from '../format'

export function StatusBadge({ status }: { status: ProjectStatus }) {
  return (
    <Badge color={statusColors[status]} variant="filled" autoContrast>
      {statusLabels[status]}
    </Badge>
  )
}
