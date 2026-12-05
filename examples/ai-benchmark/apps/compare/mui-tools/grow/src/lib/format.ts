import type { ProjectStatus } from '../data'

const currency = new Intl.NumberFormat('en-US', {
  style: 'currency',
  currency: 'USD',
  maximumFractionDigits: 0
})

const dateFormat = new Intl.DateTimeFormat('en-US', {
  month: 'short',
  day: 'numeric',
  year: 'numeric'
})

const relative = new Intl.RelativeTimeFormat('en', { numeric: 'auto' })

export function formatCurrency(value: number): string {
  return currency.format(value)
}

/** Parses a `YYYY-MM-DD` string as a local calendar date (avoids UTC off-by-one). */
export function parseIsoDate(value: string): Date {
  const [y, m, d] = value.split('-').map(Number)
  return new Date(y ?? 1970, (m ?? 1) - 1, d ?? 1)
}

export function formatDate(value: string): string {
  return dateFormat.format(parseIsoDate(value))
}

export function isOverdue(dueDate: string, now: Date = new Date()): boolean {
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate())
  return parseIsoDate(dueDate) < today
}

const units: Array<[Intl.RelativeTimeFormatUnit, number]> = [
  ['year', 365 * 24 * 3600],
  ['month', 30 * 24 * 3600],
  ['week', 7 * 24 * 3600],
  ['day', 24 * 3600],
  ['hour', 3600],
  ['minute', 60]
]

export function formatRelativeTime(iso: string, now: number = Date.now()): string {
  const diffSeconds = Math.round((new Date(iso).getTime() - now) / 1000)
  for (const [unit, seconds] of units) {
    if (Math.abs(diffSeconds) >= seconds) {
      return relative.format(Math.round(diffSeconds / seconds), unit)
    }
  }
  return 'just now'
}

export function formatAbsoluteDateTime(iso: string): string {
  return new Date(iso).toLocaleString('en-US', {
    dateStyle: 'medium',
    timeStyle: 'short'
  })
}

export const statusLabels: Record<ProjectStatus, string> = {
  planning: 'Planning',
  active: 'Active',
  'at-risk': 'At risk',
  done: 'Done'
}

export const statusOrder: ProjectStatus[] = ['planning', 'active', 'at-risk', 'done']
