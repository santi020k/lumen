import { Badge } from '@mantine/core'
import type { InvoiceStatus } from '../data'
import { statusColors, statusLabels } from '../format'

export function StatusBadge({ status }: { status: InvoiceStatus }) {
  return (
    <Badge color={statusColors[status]} variant="filled" autoContrast>
      {statusLabels[status]}
    </Badge>
  )
}
