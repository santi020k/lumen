import type { InvoiceStatus } from '@/data'

export const statusLabels: Record<InvoiceStatus, string> = {
  draft: 'Draft',
  sent: 'Sent',
  paid: 'Paid',
  overdue: 'Overdue'
}

export const statusBadgeVariant: Record<InvoiceStatus, 'outline' | 'default' | 'destructive' | 'secondary'> = {
  draft: 'outline',
  sent: 'default',
  paid: 'secondary',
  overdue: 'destructive'
}

export function isStatus(value: unknown): value is InvoiceStatus {
  return typeof value === 'string' && value in statusLabels
}

const currency = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' })
export const formatCurrency = (value: number) => currency.format(value)

export function formatDate(iso: string): string {
  const [year, month, day] = iso.split('-').map(Number)
  if (!year || !month || !day) return iso
  return new Date(year, month - 1, day).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })
}
