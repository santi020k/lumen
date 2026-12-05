import { Badge } from '@mantine/core'
import type { InvoiceStatus } from '../data'
import { statusMeta } from '../invoiceStatus'

export function StatusBadge({ status }: { status: InvoiceStatus }) {
  const meta = statusMeta(status)
  return (
    <Badge variant="dot" color={meta.color} size="sm">
      {meta.label}
    </Badge>
  )
}
