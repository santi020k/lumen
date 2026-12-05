import { notifications } from '@mantine/notifications'
import type { InvoiceStatus } from './data'

export const STATUS_META: Record<InvoiceStatus, { label: string; color: string }> = {
  draft: { label: 'Draft', color: 'gray.8' },
  sent: { label: 'Sent', color: 'blue.9' },
  paid: { label: 'Paid', color: 'teal.9' },
  overdue: { label: 'Overdue', color: 'red.9' }
}

export const STATUS_OPTIONS = (Object.keys(STATUS_META) as InvoiceStatus[]).map(value => ({
  value,
  label: STATUS_META[value].label
}))

export function isStatus(value: string | null): value is InvoiceStatus {
  return STATUS_OPTIONS.some(option => option.value === value)
}

const currency = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' })

export function formatMoney(value: number): string {
  return currency.format(value)
}

const dateFormat = new Intl.DateTimeFormat('en-US', { month: 'short', day: 'numeric', year: 'numeric' })

export function formatDate(iso: string): string {
  const [year = 1970, month = 1, day = 1] = iso.split('-').map(Number)
  return dateFormat.format(new Date(year, month - 1, day))
}

export function toast(message: string): void {
  notifications.show({
    message,
    withBorder: true,
    closeButtonProps: { 'aria-label': 'Dismiss notification' }
  })
}
