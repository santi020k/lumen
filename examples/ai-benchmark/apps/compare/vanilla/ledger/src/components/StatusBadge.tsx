import type { InvoiceStatus } from '../data'
import { STATUS_LABELS } from '../lib/format'

export function StatusBadge({ status }: { status: InvoiceStatus }) {
  return <span className={`badge badge--${status}`}>{STATUS_LABELS[status]}</span>
}
