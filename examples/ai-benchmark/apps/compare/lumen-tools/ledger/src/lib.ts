import type { Client, Invoice, InvoiceStatus } from './data'

export type BadgeVariant = 'default' | 'secondary' | 'outline' | 'destructive' | 'success' | 'warning'

export const statusOptions: ReadonlyArray<{ value: InvoiceStatus; label: string }> = [
  { value: 'draft', label: 'Draft' },
  { value: 'sent', label: 'Sent' },
  { value: 'paid', label: 'Paid' },
  { value: 'overdue', label: 'Overdue' }
]

export const isInvoiceStatus = (value: string): value is InvoiceStatus =>
  statusOptions.some(option => option.value === value)

export const statusLabel = (status: InvoiceStatus): string =>
  statusOptions.find(option => option.value === status)?.label ?? status

export const statusBadgeVariant = (status: InvoiceStatus): BadgeVariant => {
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

const currencyFormatter = new Intl.NumberFormat('en-US', {
  style: 'currency',
  currency: 'USD',
  minimumFractionDigits: 2,
  maximumFractionDigits: 2
})

export const formatCurrency = (value: number): string => currencyFormatter.format(value)

const dateFormatter = new Intl.DateTimeFormat('en-US', {
  month: 'short',
  day: 'numeric',
  year: 'numeric',
  timeZone: 'UTC'
})

/** Formats an ISO calendar date (YYYY-MM-DD) without shifting it across time zones. */
export const formatDate = (isoDate: string): string => {
  const date = new Date(`${isoDate}T00:00:00Z`)

  return Number.isNaN(date.getTime()) ? isoDate : dateFormatter.format(date)
}

/** Today's local calendar date as YYYY-MM-DD. */
export const todayIso = (): string => {
  const now = new Date()
  const month = String(now.getMonth() + 1).padStart(2, '0')
  const day = String(now.getDate()).padStart(2, '0')

  return `${now.getFullYear()}-${month}-${day}`
}

export const findClient = (clients: readonly Client[], id: string): Client | undefined =>
  clients.find(client => client.id === id)

export const sumAmounts = (invoices: readonly Invoice[], statuses: readonly InvoiceStatus[]): number =>
  invoices.filter(invoice => statuses.includes(invoice.status)).reduce((sum, invoice) => sum + invoice.amount, 0)

/** Next sequential invoice number, such as INV-1048 after INV-1047. */
export const nextInvoiceNumber = (invoices: readonly Invoice[]): string => {
  const highest = invoices.reduce((max, invoice) => {
    const match = /(\d+)$/.exec(invoice.number)
    const value = match ? Number(match[1]) : 0

    return Number.isFinite(value) && value > max ? value : max
  }, 1000)

  return `INV-${highest + 1}`
}

export const createId = (): string =>
  typeof crypto !== 'undefined' && 'randomUUID' in crypto
    ? crypto.randomUUID()
    : `i-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`
