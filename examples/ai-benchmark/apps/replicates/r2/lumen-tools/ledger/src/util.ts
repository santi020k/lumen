import type { InvoiceStatus } from './data'

export type BadgeTone = 'default' | 'secondary' | 'destructive' | 'success'

export const statusLabels: Record<InvoiceStatus, string> = {
  draft: 'Draft',
  sent: 'Sent',
  paid: 'Paid',
  overdue: 'Overdue'
}

export const statusTones: Record<InvoiceStatus, BadgeTone> = {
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

const currency = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', maximumFractionDigits: 2 })

export const formatMoney = (n: number): string => currency.format(n)

export const formatDate = (iso: string): string =>
  new Date(`${iso}T00:00:00`).toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: 'numeric' })
