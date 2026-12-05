import { notifications } from '@mantine/notifications'
import type { ProjectStatus } from './data'

export const STATUS_META: Record<ProjectStatus, { label: string; color: string }> = {
  planning: { label: 'Planning', color: 'gray.8' },
  active: { label: 'Active', color: 'blue.9' },
  'at-risk': { label: 'At risk', color: 'yellow.5' },
  done: { label: 'Done', color: 'teal.9' }
}

export const STATUS_OPTIONS = (Object.keys(STATUS_META) as ProjectStatus[]).map(value => ({
  value,
  label: STATUS_META[value].label
}))

const currency = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', maximumFractionDigits: 0 })

export function formatMoney(value: number): string {
  return currency.format(value)
}

function parseLocalDate(iso: string): Date {
  const [year = 1970, month = 1, day = 1] = iso.split('-').map(Number)
  return new Date(year, month - 1, day)
}

const dateFormat = new Intl.DateTimeFormat('en-US', { month: 'short', day: 'numeric', year: 'numeric' })

export function formatDate(iso: string): string {
  return dateFormat.format(parseLocalDate(iso))
}

const relative = new Intl.RelativeTimeFormat('en', { numeric: 'auto' })

export function formatRelative(iso: string, now: number): string {
  const seconds = Math.round((new Date(iso).getTime() - now) / 1000)
  const units: [Intl.RelativeTimeFormatUnit, number][] = [
    ['day', 86400],
    ['hour', 3600],
    ['minute', 60]
  ]
  for (const [unit, size] of units) {
    if (Math.abs(seconds) >= size) return relative.format(Math.round(seconds / size), unit)
  }
  return relative.format(seconds, 'second')
}

export function toast(message: string): void {
  notifications.show({
    message,
    withBorder: true,
    closeButtonProps: { 'aria-label': 'Dismiss notification' }
  })
}
