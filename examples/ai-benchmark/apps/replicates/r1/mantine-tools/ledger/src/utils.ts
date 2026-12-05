import type { InvoiceStatus } from './data'

export const statusMeta: Record<InvoiceStatus, { label: string; color: string }> = {
  draft: { label: 'Draft', color: '#495057' },
  sent: { label: 'Sent', color: '#1864ab' },
  paid: { label: 'Paid', color: '#1e6b32' },
  overdue: { label: 'Overdue', color: '#a61e1e' }
}

export const statusOptions = (Object.keys(statusMeta) as InvoiceStatus[]).map((value) => ({
  value,
  label: statusMeta[value].label
}))

export function isStatus(value: string | null): value is InvoiceStatus {
  return value === 'draft' || value === 'sent' || value === 'paid' || value === 'overdue'
}

const currency = new Intl.NumberFormat('en-US', {
  style: 'currency',
  currency: 'USD',
  maximumFractionDigits: 2
})

export const formatMoney = (n: number): string => currency.format(n)

export function formatDate(iso: string): string {
  return new Date(`${iso}T00:00:00`).toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric'
  })
}
