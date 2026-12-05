import { Badge } from '@mantine/core'
import type { InvoiceStatus } from '../data'
import { STATUS_COLORS, STATUS_LABELS } from '../lib/format'

export function StatusBadge({ status }: { status: InvoiceStatus }) {
  return (
    <Badge variant="dot" color={STATUS_COLORS[status]} size="sm">
      {STATUS_LABELS[status]}
    </Badge>
  )
}
