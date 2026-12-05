import type { ProjectStatus } from './data'

export const statusLabels: Record<ProjectStatus, string> = {
  planning: 'Planning',
  active: 'Active',
  'at-risk': 'At risk',
  done: 'Done'
}

// Light shades with auto-contrast (dark text) keep 4.5:1 in both color schemes.
export const statusColors: Record<ProjectStatus, string> = {
  planning: 'gray.4',
  active: 'indigo.3',
  'at-risk': 'red.4',
  done: 'green.4'
}

export const statusOptions = (Object.keys(statusLabels) as ProjectStatus[]).map((value) => ({
  value,
  label: statusLabels[value]
}))

export function isStatus(value: string | null): value is ProjectStatus {
  return value !== null && value in statusLabels
}

const dateFormat = new Intl.DateTimeFormat('en-US', { month: 'short', day: 'numeric', year: 'numeric' })

export function formatDate(iso: string): string {
  const [y = 0, m = 1, d = 1] = iso.split('-').map(Number)
  return dateFormat.format(new Date(y, m - 1, d))
}

const currency = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', maximumFractionDigits: 0 })
const compactCurrency = new Intl.NumberFormat('en-US', {
  style: 'currency',
  currency: 'USD',
  notation: 'compact',
  maximumFractionDigits: 1
})

export const formatMoney = (n: number): string => currency.format(n)
export const formatCompactMoney = (n: number): string => compactCurrency.format(n)

const relative = new Intl.RelativeTimeFormat('en', { numeric: 'auto' })

export function formatRelative(iso: string, now: number = Date.now()): string {
  const seconds = (new Date(iso).getTime() - now) / 1000
  const units: [Intl.RelativeTimeFormatUnit, number][] = [
    ['day', 86400],
    ['hour', 3600],
    ['minute', 60]
  ]
  for (const [unit, size] of units) {
    if (Math.abs(seconds) >= size) return relative.format(Math.round(seconds / size), unit)
  }
  return relative.format(0, 'second')
}
