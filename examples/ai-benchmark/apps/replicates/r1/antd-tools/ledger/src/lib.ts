import type { InvoiceStatus } from './data'

export type ThemeMode = 'light' | 'dark'

export const statusLabels: Record<InvoiceStatus, string> = {
  draft: 'Draft',
  sent: 'Sent',
  paid: 'Paid',
  overdue: 'Overdue'
}

export const statusOptions = (Object.keys(statusLabels) as InvoiceStatus[]).map((value) => ({
  value,
  label: statusLabels[value]
}))

export const isStatus = (value: string): value is InvoiceStatus => value in statusLabels

const currency = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' })
export const formatMoney = (n: number): string => currency.format(n)

const dateFmt = new Intl.DateTimeFormat('en-US', { dateStyle: 'medium', timeZone: 'UTC' })
export const formatDate = (iso: string): string => dateFmt.format(new Date(`${iso}T00:00:00Z`))
