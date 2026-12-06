import type { InvoiceStatus } from '@/data'

export const statusLabels: Record<InvoiceStatus, string> = {
  draft: 'Draft',
  sent: 'Sent',
  paid: 'Paid',
  overdue: 'Overdue'
}

export const statusOrder: InvoiceStatus[] = ['draft', 'sent', 'paid', 'overdue']

export function isStatus(value: unknown): value is InvoiceStatus {
  return value === 'draft' || value === 'sent' || value === 'paid' || value === 'overdue'
}

const currency = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' })

export function formatMoney(value: number): string {
  return currency.format(value)
}

/** Formats a yyyy-mm-dd string without timezone shifts. */
export function formatDate(value: string): string {
  const [year, month, day] = value.split('-').map(Number)
  if (!year || !month || !day) return value
  return new Date(year, month - 1, day).toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric'
  })
}
