import type { InvoiceStatus } from './data'

export const statusLabels: Record<InvoiceStatus, string> = {
  draft: 'Draft',
  sent: 'Sent',
  paid: 'Paid',
  overdue: 'Overdue'
}

export const statusOrder: InvoiceStatus[] = ['draft', 'sent', 'paid', 'overdue']

export const statusColors: Record<InvoiceStatus, 'info' | 'success' | 'error' | 'default'> = {
  draft: 'default',
  sent: 'info',
  paid: 'success',
  overdue: 'error'
}

export function formatDate(value: string): string {
  const [y, m, d] = value.split('-').map(Number)
  const date = new Date(y ?? 1970, (m ?? 1) - 1, d ?? 1)
  return new Intl.DateTimeFormat('en', { year: 'numeric', month: 'short', day: 'numeric' }).format(date)
}

const currency = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' })
export const formatMoney = (n: number): string => currency.format(n)

export function todayIso(): string {
  const d = new Date()
  const pad = (n: number) => String(n).padStart(2, '0')
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`
}
