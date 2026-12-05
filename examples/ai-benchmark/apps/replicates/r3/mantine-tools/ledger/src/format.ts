import { clients } from './data'
import type { InvoiceStatus } from './data'

export const statusLabels: Record<InvoiceStatus, string> = {
  draft: 'Draft',
  sent: 'Sent',
  paid: 'Paid',
  overdue: 'Overdue'
}

// Light shades with auto-contrast (dark text) keep 4.5:1 in both color schemes.
export const statusColors: Record<InvoiceStatus, string> = {
  draft: 'gray.4',
  sent: 'indigo.3',
  paid: 'green.4',
  overdue: 'red.4'
}

export const statusOptions = (Object.keys(statusLabels) as InvoiceStatus[]).map((value) => ({
  value,
  label: statusLabels[value]
}))

export function isStatus(value: string | null): value is InvoiceStatus {
  return value !== null && value in statusLabels
}

export const clientOptions = clients.map((c) => ({ value: c.id, label: c.name }))

export const clientName = (id: string): string => clients.find((c) => c.id === id)?.name ?? 'Unknown client'

const dateFormat = new Intl.DateTimeFormat('en-US', { month: 'short', day: 'numeric', year: 'numeric' })

export function formatDate(iso: string): string {
  const [y = 0, m = 1, d = 1] = iso.split('-').map(Number)
  return dateFormat.format(new Date(y, m - 1, d))
}

export function todayIso(): string {
  const now = new Date()
  const month = String(now.getMonth() + 1).padStart(2, '0')
  const day = String(now.getDate()).padStart(2, '0')
  return `${now.getFullYear()}-${month}-${day}`
}

const currency = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' })

export const formatMoney = (n: number): string => currency.format(n)
