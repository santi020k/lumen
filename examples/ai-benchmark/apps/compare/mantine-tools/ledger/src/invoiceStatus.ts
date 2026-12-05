import type { InvoiceStatus } from './data'

export const STATUS_OPTIONS: { value: InvoiceStatus; label: string; color: string }[] = [
  { value: 'draft', label: 'Draft', color: 'gray' },
  { value: 'sent', label: 'Sent', color: 'blue' },
  { value: 'overdue', label: 'Overdue', color: 'red' },
  { value: 'paid', label: 'Paid', color: 'green' }
]

export function isInvoiceStatus(value: string): value is InvoiceStatus {
  return STATUS_OPTIONS.some((option) => option.value === value)
}

export function statusMeta(status: InvoiceStatus) {
  return STATUS_OPTIONS.find((option) => option.value === status) ?? { value: status, label: status, color: 'gray' }
}
