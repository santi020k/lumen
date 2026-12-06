import type { Invoice, InvoiceStatus } from '../data'
import { parseISODate } from './datePicker'

const currency = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', minimumFractionDigits: 2 })
const dateFormat = new Intl.DateTimeFormat('en-US', { month: 'short', day: 'numeric', year: 'numeric' })

export const formatCurrency = (value: number): string => currency.format(value)

export const formatDate = (isoDate: string): string => dateFormat.format(parseISODate(isoDate))

export type BadgeStatus = 'default' | 'processing' | 'error' | 'success'

export const STATUS_META: Record<InvoiceStatus, { label: string; badge: BadgeStatus }> = {
  draft: { label: 'Draft', badge: 'default' },
  sent: { label: 'Sent', badge: 'processing' },
  overdue: { label: 'Overdue', badge: 'error' },
  paid: { label: 'Paid', badge: 'success' }
}

export const STATUS_OPTIONS: { value: InvoiceStatus; label: string }[] = (
  Object.keys(STATUS_META) as InvoiceStatus[]
).map((value) => ({ value, label: STATUS_META[value].label }))

export const sumAmounts = (list: Invoice[], statuses: InvoiceStatus[]): { total: number; count: number } =>
  list.reduce(
    (acc, invoice) =>
      statuses.includes(invoice.status) ? { total: acc.total + invoice.amount, count: acc.count + 1 } : acc,
    { total: 0, count: 0 }
  )

/** Next sequential number after the highest existing `INV-####`. */
export const nextInvoiceNumber = (list: Invoice[]): string => {
  const highest = list.reduce((max, invoice) => {
    const numeric = Number(invoice.number.replace(/\D/g, ''))
    return Number.isFinite(numeric) && numeric > max ? numeric : max
  }, 1000)
  return `INV-${highest + 1}`
}

export const pluralize = (count: number, singular: string, plural = `${singular}s`): string =>
  `${count} ${count === 1 ? singular : plural}`
