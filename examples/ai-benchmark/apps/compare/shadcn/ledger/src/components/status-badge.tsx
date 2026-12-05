import type { ComponentProps } from 'react'

import { Badge } from '@/components/ui/badge'
import type { InvoiceStatus } from '@/data'
import { statusLabels } from '@/lib/invoices'

const statusVariants: Record<InvoiceStatus, ComponentProps<typeof Badge>['variant']> = {
  draft: 'outline',
  sent: 'default',
  overdue: 'destructive',
  paid: 'secondary'
}

export function StatusBadge({ status }: { status: InvoiceStatus }) {
  return <Badge variant={statusVariants[status]}>{statusLabels[status]}</Badge>
}
