import type { Invoice, InvoiceStatus } from '@/data'

export const statusOptions: ReadonlyArray<{ value: InvoiceStatus; label: string }> = [
  { value: 'draft', label: 'Draft' },
  { value: 'sent', label: 'Sent' },
  { value: 'paid', label: 'Paid' },
  { value: 'overdue', label: 'Overdue' }
]

export const statusLabels: Record<InvoiceStatus, string> = {
  draft: 'Draft',
  sent: 'Sent',
  paid: 'Paid',
  overdue: 'Overdue'
}

/** Badge colour classes; every pair meets WCAG AA contrast in both themes. */
export const statusBadgeClasses: Record<InvoiceStatus, string> = {
  draft: 'bg-secondary text-secondary-foreground',
  sent: 'bg-sky-100 text-sky-900 dark:bg-sky-950 dark:text-sky-200',
  paid: 'bg-emerald-100 text-emerald-900 dark:bg-emerald-950 dark:text-emerald-200',
  overdue: 'bg-red-100 text-red-900 dark:bg-red-950 dark:text-red-200'
}

export function isInvoiceStatus(value: unknown): value is InvoiceStatus {
  return statusOptions.some((option) => option.value === value)
}

/** Returns the next sequential invoice number, e.g. `INV-1048`. */
export function nextInvoiceNumber(invoices: readonly Invoice[]): string {
  const highest = invoices.reduce((max, invoice) => {
    const match = /(\d+)$/.exec(invoice.number)
    return match ? Math.max(max, Number(match[1])) : max
  }, 1000)
  return `INV-${highest + 1}`
}
