import { Badge } from '@mantine/core'
import type { ProjectStatus } from '../data'
import { STATUS_OPTIONS } from '../types'

export function statusMeta(status: ProjectStatus) {
  return STATUS_OPTIONS.find((option) => option.value === status) ?? { value: status, label: status, color: 'gray' }
}

export function StatusBadge({ status }: { status: ProjectStatus }) {
  const meta = statusMeta(status)
  return (
    <Badge variant="dot" color={meta.color} size="sm">
      {meta.label}
    </Badge>
  )
}
