import type { Client, Invoice, InvoiceStatus } from './data'

export const statusLabels: Record<InvoiceStatus, string> = {
  draft: 'Draft',
  sent: 'Sent',
  paid: 'Paid',
  overdue: 'Overdue'
}

export const statusOrder: InvoiceStatus[] = ['draft', 'sent', 'overdue', 'paid']

export function isInvoiceStatus(value: string): value is InvoiceStatus {
  return (statusOrder as string[]).includes(value)
}

const currency = new Intl.NumberFormat('en-US', {
  style: 'currency',
  currency: 'USD',
  minimumFractionDigits: 2,
  maximumFractionDigits: 2
})

export function formatCurrency(value: number): string {
  return currency.format(value)
}

const dateFormat = new Intl.DateTimeFormat('en-US', {
  month: 'short',
  day: 'numeric',
  year: 'numeric',
  timeZone: 'UTC'
})

/** Formats a YYYY-MM-DD date string without shifting it into the local time zone. */
export function formatDate(isoDate: string): string {
  const parsed = new Date(`${isoDate}T00:00:00Z`)
  return Number.isNaN(parsed.getTime()) ? isoDate : dateFormat.format(parsed)
}

export function todayIso(): string {
  const now = new Date()
  const month = String(now.getMonth() + 1).padStart(2, '0')
  const day = String(now.getDate()).padStart(2, '0')
  return `${now.getFullYear()}-${month}-${day}`
}

export function findClient(clients: Client[], id: string): Client | undefined {
  return clients.find((client) => client.id === id)
}

/** Next sequential invoice number, e.g. INV-1047 → INV-1048. */
export function nextInvoiceNumber(invoices: Invoice[]): string {
  const highest = invoices.reduce((max, invoice) => {
    const match = /(\d+)$/.exec(invoice.number)
    const value = match?.[1] ? Number(match[1]) : 0
    return Math.max(max, value)
  }, 1000)
  return `INV-${highest + 1}`
}

export function sumAmounts(invoices: Invoice[]): number {
  return invoices.reduce((sum, invoice) => sum + invoice.amount, 0)
}
