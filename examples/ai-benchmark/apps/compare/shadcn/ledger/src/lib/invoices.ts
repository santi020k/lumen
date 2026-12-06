import type { Client, Invoice, InvoiceStatus } from '@/data'

export const statusLabels: Record<InvoiceStatus, string> = {
  draft: 'Draft',
  sent: 'Sent',
  overdue: 'Overdue',
  paid: 'Paid'
}

export const statusOrder: readonly InvoiceStatus[] = ['draft', 'sent', 'overdue', 'paid']

export function clientById(list: readonly Client[], id: string): Client | undefined {
  return list.find((client) => client.id === id)
}

/** Next sequential invoice number, e.g. `INV-1048`. */
export function nextInvoiceNumber(list: readonly Invoice[]): string {
  const highest = list.reduce((max, invoice) => {
    const value = Number.parseInt(invoice.number.replace(/\D/g, ''), 10)

    return Number.isFinite(value) && value > max ? value : max
  }, 1000)

  return `INV-${highest + 1}`
}

export function sumAmounts(list: readonly Invoice[]): number {
  return list.reduce((sum, invoice) => sum + invoice.amount, 0)
}
