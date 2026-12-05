import type { InvoiceStatus } from './data'

export const statusLabels: Record<InvoiceStatus, string> = {
  draft: 'Draft',
  sent: 'Sent',
  paid: 'Paid',
  overdue: 'Overdue'
}

export const statusVariants: Record<InvoiceStatus, 'secondary' | 'default' | 'success' | 'destructive'> = {
  draft: 'secondary',
  sent: 'default',
  paid: 'success',
  overdue: 'destructive'
}

export const statusOptions = (Object.keys(statusLabels) as InvoiceStatus[]).map(value => ({
  value,
  label: statusLabels[value]
}))

export const isStatus = (value: string): value is InvoiceStatus => value in statusLabels

const dateFormat = new Intl.DateTimeFormat('en-US', { dateStyle: 'medium', timeZone: 'UTC' })
export const formatDate = (iso: string): string => dateFormat.format(new Date(`${iso}T00:00:00Z`))

const moneyFormat = new Intl.NumberFormat('en-US', {
  style: 'currency',
  currency: 'USD',
  minimumFractionDigits: 0,
  maximumFractionDigits: 2
})
export const formatMoney = (n: number): string => moneyFormat.format(n)
