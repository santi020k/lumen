import type { InvoiceStatus } from './data'

export const statusLabels: Record<InvoiceStatus, string> = {
  draft: 'Draft',
  sent: 'Sent',
  paid: 'Paid',
  overdue: 'Overdue'
}

export const statusOptions = [
  { value: 'draft', label: 'Draft' },
  { value: 'sent', label: 'Sent' },
  { value: 'paid', label: 'Paid' },
  { value: 'overdue', label: 'Overdue' }
]

export const isStatus = (value: string): value is InvoiceStatus => value in statusLabels

export const statusVariant: Record<InvoiceStatus, 'default' | 'secondary' | 'success' | 'warning'> = {
  draft: 'secondary',
  sent: 'default',
  paid: 'success',
  overdue: 'warning'
}

const currency = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', maximumFractionDigits: 2 })
export const formatMoney = (n: number): string => currency.format(n)

const dateFmt = new Intl.DateTimeFormat('en-US', { dateStyle: 'medium', timeZone: 'UTC' })
export const formatDate = (iso: string): string => dateFmt.format(new Date(iso + 'T00:00:00Z'))
