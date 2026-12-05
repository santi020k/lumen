import type { InvoiceStatus } from '../data'

const wholeCurrency = new Intl.NumberFormat('en-US', {
  style: 'currency',
  currency: 'USD',
  maximumFractionDigits: 0
})

const centsCurrency = new Intl.NumberFormat('en-US', {
  style: 'currency',
  currency: 'USD',
  minimumFractionDigits: 2,
  maximumFractionDigits: 2
})

const dateFormat = new Intl.DateTimeFormat('en-US', {
  month: 'short',
  day: 'numeric',
  year: 'numeric'
})

/** Whole-dollar amounts render without cents; anything else shows two decimals. */
export function formatCurrency(value: number): string {
  return Number.isInteger(value) ? wholeCurrency.format(value) : centsCurrency.format(value)
}

/** Parses a `YYYY-MM-DD` string as a local calendar date (avoids UTC off-by-one). */
export function parseIsoDate(value: string): Date {
  const [y, m, d] = value.split('-').map(Number)
  return new Date(y ?? 1970, (m ?? 1) - 1, d ?? 1)
}

export function formatDate(value: string): string {
  return dateFormat.format(parseIsoDate(value))
}

/** Today's local date as `YYYY-MM-DD`. */
export function todayIso(now: Date = new Date()): string {
  const pad = (n: number) => String(n).padStart(2, '0')
  return `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`
}

export const statusLabels: Record<InvoiceStatus, string> = {
  draft: 'Draft',
  sent: 'Sent',
  paid: 'Paid',
  overdue: 'Overdue'
}

export const statusOrder: InvoiceStatus[] = ['draft', 'sent', 'overdue', 'paid']

export function parseStatus(value: string): InvoiceStatus | undefined {
  return statusOrder.find((s) => s === value)
}
