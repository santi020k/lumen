import type { ProjectStatus } from '../data'
import { STATUS_LABELS } from '../lib/format'

export function StatusBadge({ status }: { status: ProjectStatus }) {
  return <span className={`badge badge--${status}`}>{STATUS_LABELS[status]}</span>
}
