import type { BadgeProps } from '@santi020k/lumen-react'
import type { InvoiceStatus } from '../data'

export const statusOptions: { label: string; value: InvoiceStatus }[] = [
  { label: 'Draft', value: 'draft' },
  { label: 'Sent', value: 'sent' },
  { label: 'Paid', value: 'paid' },
  { label: 'Overdue', value: 'overdue' }
]

export const statusLabel = (status: InvoiceStatus): string =>
  statusOptions.find(option => option.value === status)?.label ?? status

export const statusBadgeVariant = (status: InvoiceStatus): BadgeProps['variant'] => {
  switch (status) {
    case 'draft':
      return 'secondary'
    case 'sent':
      return 'default'
    case 'paid':
      return 'success'
    case 'overdue':
      return 'destructive'
  }
}

export const isInvoiceStatus = (value: string): value is InvoiceStatus =>
  statusOptions.some(option => option.value === value)

const currency = new Intl.NumberFormat('en-US', {
  currency: 'USD',
  maximumFractionDigits: 2,
  minimumFractionDigits: 0,
  style: 'currency'
})

export const formatCurrency = (value: number): string => currency.format(value)

/** Parses a YYYY-MM-DD string as a local calendar date. */
export const parseDateOnly = (value: string): Date => {
  const [year = 0, month = 1, day = 1] = value.split('-').map(Number)

  return new Date(year, month - 1, day)
}

const dateFormat = new Intl.DateTimeFormat('en-US', { day: 'numeric', month: 'short', year: 'numeric' })

export const formatDate = (value: string): string => dateFormat.format(parseDateOnly(value))

/** Today as a local YYYY-MM-DD string. */
export const todayDateOnly = (): string => {
  const now = new Date()
  const month = String(now.getMonth() + 1).padStart(2, '0')
  const day = String(now.getDate()).padStart(2, '0')

  return `${now.getFullYear()}-${month}-${day}`
}
