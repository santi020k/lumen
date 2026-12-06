import type { InvoiceStatus } from '../data'

const currencyFormatter = new Intl.NumberFormat('en-US', {
  style: 'currency',
  currency: 'USD',
  minimumFractionDigits: 0,
  maximumFractionDigits: 2
})

const dateFormatter = new Intl.DateTimeFormat('en-US', {
  month: 'short',
  day: 'numeric',
  year: 'numeric'
})

export function formatCurrency(value: number): string {
  return currencyFormatter.format(value)
}

/** Parses a `YYYY-MM-DD` string as a local calendar date. */
export function parseDateOnly(value: string): Date {
  const [year = 0, month = 1, day = 1] = value.split('-').map(Number)
  return new Date(year, month - 1, day)
}

export function formatDate(value: string): string {
  return dateFormatter.format(parseDateOnly(value))
}

/** Today's local date as `YYYY-MM-DD`. */
export function todayIso(): string {
  const now = new Date()
  const month = String(now.getMonth() + 1).padStart(2, '0')
  const day = String(now.getDate()).padStart(2, '0')
  return `${now.getFullYear()}-${month}-${day}`
}

export const STATUS_LABELS: Record<InvoiceStatus, string> = {
  draft: 'Draft',
  sent: 'Sent',
  paid: 'Paid',
  overdue: 'Overdue'
}

export const STATUS_COLORS: Record<InvoiceStatus, string> = {
  draft: 'gray',
  sent: 'indigo',
  paid: 'green',
  overdue: 'red'
}

export const STATUS_OPTIONS: { value: InvoiceStatus; label: string }[] = [
  { value: 'draft', label: STATUS_LABELS.draft },
  { value: 'sent', label: STATUS_LABELS.sent },
  { value: 'paid', label: STATUS_LABELS.paid },
  { value: 'overdue', label: STATUS_LABELS.overdue }
]

export function isInvoiceStatus(value: string | null): value is InvoiceStatus {
  return value === 'draft' || value === 'sent' || value === 'paid' || value === 'overdue'
}
