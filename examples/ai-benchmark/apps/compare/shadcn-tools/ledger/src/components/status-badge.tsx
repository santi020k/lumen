import { CheckIcon, PencilLineIcon, SendIcon, TriangleAlertIcon } from 'lucide-react'
import type { ComponentProps } from 'react'

import { Badge } from '@/components/ui/badge'
import type { InvoiceStatus } from '@/data'
import { statusLabels } from '@/lib/format'

const statusVariant: Record<InvoiceStatus, ComponentProps<typeof Badge>['variant']> = {
  draft: 'outline',
  sent: 'default',
  overdue: 'destructive',
  paid: 'secondary'
}

const statusIcon: Record<InvoiceStatus, typeof CheckIcon> = {
  draft: PencilLineIcon,
  sent: SendIcon,
  overdue: TriangleAlertIcon,
  paid: CheckIcon
}

export function StatusBadge({ status }: { status: InvoiceStatus }) {
  const Icon = statusIcon[status]
  return (
    <Badge variant={statusVariant[status]}>
      <Icon data-icon="inline-start" aria-hidden="true" />
      {statusLabels[status]}
    </Badge>
  )
}
