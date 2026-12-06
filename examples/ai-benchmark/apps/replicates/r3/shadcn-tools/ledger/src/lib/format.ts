import type { InvoiceStatus } from '@/data'

export const statusLabels: Record<InvoiceStatus, string> = {
  draft: 'Draft',
  sent: 'Sent',
  paid: 'Paid',
  overdue: 'Overdue'
}

export const statusOrder: InvoiceStatus[] = ['draft', 'sent', 'paid', 'overdue']

export function isInvoiceStatus(value: unknown): value is InvoiceStatus {
  return value === 'draft' || value === 'sent' || value === 'paid' || value === 'overdue'
}

const currency = new Intl.NumberFormat('en-US', {
  style: 'currency',
  currency: 'USD',
  maximumFractionDigits: 2
})

export function formatMoney(value: number): string {
  return currency.format(value)
}

export function formatDate(iso: string): string {
  const [y, m, d] = iso.split('-').map(Number)
  if (!y || !m || !d) return iso
  return new Date(y, m - 1, d).toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'short',
    day: 'numeric'
  })
}
