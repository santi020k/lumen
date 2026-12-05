import type { BadgeProps } from 'antd'
import type { Invoice, InvoiceStatus } from './data'

export const STATUS_META: Record<InvoiceStatus, { label: string; badge: NonNullable<BadgeProps['status']> }> = {
  draft: { label: 'Draft', badge: 'default' },
  sent: { label: 'Sent', badge: 'processing' },
  overdue: { label: 'Overdue', badge: 'error' },
  paid: { label: 'Paid', badge: 'success' }
}

export const STATUS_OPTIONS = (Object.keys(STATUS_META) as InvoiceStatus[]).map((value) => ({
  value,
  label: STATUS_META[value].label
}))

const currency = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', maximumFractionDigits: 2 })

export function formatCurrency(value: number): string {
  return currency.format(value)
}

/** Parses a YYYY-MM-DD string as a local calendar date. */
function parseLocalDate(value: string): Date {
  const [y = 0, m = 1, d = 1] = value.split('-').map(Number)
  return new Date(y, m - 1, d)
}

const dateFormat = new Intl.DateTimeFormat('en-US', { month: 'short', day: 'numeric', year: 'numeric' })

export function formatDate(value: string): string {
  return dateFormat.format(parseLocalDate(value))
}

/** Today's local date as YYYY-MM-DD. */
export function todayIso(): string {
  const now = new Date()
  const pad = (n: number) => String(n).padStart(2, '0')
  return `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`
}

export function nextInvoiceNumber(invoices: Invoice[]): string {
  const max = invoices.reduce((highest, inv) => {
    const n = Number(inv.number.replace(/\D/g, ''))
    return Number.isFinite(n) && n > highest ? n : highest
  }, 1000)
  return `INV-${max + 1}`
}

export function makeId(prefix: string): string {
  return `${prefix}${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`
}
