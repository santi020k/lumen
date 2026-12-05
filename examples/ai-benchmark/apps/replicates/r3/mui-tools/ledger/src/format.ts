import { clients, type Client, type InvoiceStatus } from './data'

export const statusMeta: Record<InvoiceStatus, { label: string; color: 'default' | 'primary' | 'error' | 'success' }> = {
  draft: { label: 'Draft', color: 'default' },
  sent: { label: 'Sent', color: 'primary' },
  paid: { label: 'Paid', color: 'success' },
  overdue: { label: 'Overdue', color: 'error' }
}

export const statusOrder: InvoiceStatus[] = ['draft', 'sent', 'paid', 'overdue']

export function isStatus(value: string): value is InvoiceStatus {
  return value === 'draft' || value === 'sent' || value === 'paid' || value === 'overdue'
}

export function getClient(id: string): Client | undefined {
  return clients.find(client => client.id === id)
}

export const clientName = (id: string): string => getClient(id)?.name ?? 'Unknown client'

const currency = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' })

export const formatCurrency = (value: number): string => currency.format(value)

export function formatDate(iso: string): string {
  const [year, month, day] = iso.split('-').map(Number)

  if (year === undefined || month === undefined || day === undefined) return iso

  return new Date(year, month - 1, day).toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric'
  })
}
