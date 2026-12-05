import type { InvoiceStatus } from './data'

export const statusLabels: Record<InvoiceStatus, string> = {
  draft: 'Draft',
  sent: 'Sent',
  paid: 'Paid',
  overdue: 'Overdue'
}

export const statusOrder: InvoiceStatus[] = ['draft', 'sent', 'paid', 'overdue']

export type StatusColor = 'default' | 'primary' | 'error' | 'success'

export const statusColors: Record<InvoiceStatus, StatusColor> = {
  draft: 'default',
  sent: 'primary',
  paid: 'success',
  overdue: 'error'
}

export function isStatus(value: string): value is InvoiceStatus {
  return statusOrder.some(s => s === value)
}

const currency = new Intl.NumberFormat('en-US', {
  style: 'currency',
  currency: 'USD',
  minimumFractionDigits: 2
})

export function formatMoney(value: number): string {
  return currency.format(value)
}

export function formatDate(iso: string): string {
  const [y, m, d] = iso.split('-').map(Number)
  if (!y || !m || !d) return iso
  return new Date(y, m - 1, d).toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric'
  })
}
