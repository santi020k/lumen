import type { InvoiceStatus } from '@/data'

const currencyFormatter = new Intl.NumberFormat('en-US', {
  style: 'currency',
  currency: 'USD',
  minimumFractionDigits: 0,
  maximumFractionDigits: 2
})

const dateFormatter = new Intl.DateTimeFormat('en-US', {
  month: 'short',
  day: 'numeric',
  year: 'numeric',
  timeZone: 'UTC'
})

export function formatCurrency(value: number): string {
  return currencyFormatter.format(value)
}

/** Formats an ISO date (YYYY-MM-DD) without shifting it into the local timezone. */
export function formatDate(isoDate: string): string {
  const date = new Date(`${isoDate}T00:00:00Z`)
  if (Number.isNaN(date.getTime())) return isoDate
  return dateFormatter.format(date)
}

/** Today's date in the local timezone as YYYY-MM-DD. */
export function todayIso(): string {
  const now = new Date()
  const month = String(now.getMonth() + 1).padStart(2, '0')
  const day = String(now.getDate()).padStart(2, '0')
  return `${now.getFullYear()}-${month}-${day}`
}

export const statusLabels: Record<InvoiceStatus, string> = {
  draft: 'Draft',
  sent: 'Sent',
  overdue: 'Overdue',
  paid: 'Paid'
}

export const statusOrder: InvoiceStatus[] = ['draft', 'sent', 'overdue', 'paid']

export function isInvoiceStatus(value: unknown): value is InvoiceStatus {
  return typeof value === 'string' && (statusOrder as string[]).includes(value)
}
