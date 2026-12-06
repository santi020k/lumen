import type { ProjectStatus } from '../data'

const currencyFormatter = new Intl.NumberFormat('en-US', {
  currency: 'USD',
  maximumFractionDigits: 0,
  style: 'currency'
})

const compactCurrencyFormatter = new Intl.NumberFormat('en-US', {
  currency: 'USD',
  maximumFractionDigits: 1,
  notation: 'compact',
  style: 'currency'
})

const dateFormatter = new Intl.DateTimeFormat('en-US', {
  day: 'numeric',
  month: 'short',
  timeZone: 'UTC',
  year: 'numeric'
})

const longDateTimeFormatter = new Intl.DateTimeFormat('en-US', {
  dateStyle: 'medium',
  timeStyle: 'short'
})

const relativeFormatter = new Intl.RelativeTimeFormat('en-US', { numeric: 'auto' })

export const formatCurrency = (value: number): string => currencyFormatter.format(value)

export const formatCompactCurrency = (value: number): string => compactCurrencyFormatter.format(value)

/** Formats an ISO date-only string (YYYY-MM-DD) without shifting it across time zones. */
export const formatDate = (isoDate: string): string => {
  const date = new Date(`${isoDate}T00:00:00Z`)

  return Number.isNaN(date.getTime()) ? isoDate : dateFormatter.format(date)
}

export const formatDateTime = (iso: string): string => longDateTimeFormatter.format(new Date(iso))

const relativeSteps: readonly [Intl.RelativeTimeFormatUnit, number][] = [
  ['year', 60 * 60 * 24 * 365],
  ['month', 60 * 60 * 24 * 30],
  ['week', 60 * 60 * 24 * 7],
  ['day', 60 * 60 * 24],
  ['hour', 60 * 60],
  ['minute', 60]
]

export const formatRelativeTime = (iso: string, now: number = Date.now()): string => {
  const seconds = Math.round((new Date(iso).getTime() - now) / 1000)
  const absolute = Math.abs(seconds)

  if (absolute < 45) return 'just now'

  for (const [unit, size] of relativeSteps) {
    if (absolute >= size) return relativeFormatter.format(Math.round(seconds / size), unit)
  }

  return relativeFormatter.format(Math.round(seconds / 60), 'minute')
}

export const statusLabels: Record<ProjectStatus, string> = {
  active: 'Active',
  'at-risk': 'At risk',
  done: 'Done',
  planning: 'Planning'
}

export const statusOrder: readonly ProjectStatus[] = ['planning', 'active', 'at-risk', 'done']

export const isProjectStatus = (value: string): value is ProjectStatus =>
  (statusOrder as readonly string[]).includes(value)
