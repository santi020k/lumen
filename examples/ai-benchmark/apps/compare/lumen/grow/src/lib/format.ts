import type { BadgeProps } from '@santi020k/lumen-react'
import type { ProjectStatus } from '../data'

export const statusOptions: { label: string; value: ProjectStatus }[] = [
  { label: 'Planning', value: 'planning' },
  { label: 'Active', value: 'active' },
  { label: 'At risk', value: 'at-risk' },
  { label: 'Done', value: 'done' }
]

export const statusLabel = (status: ProjectStatus): string =>
  statusOptions.find(option => option.value === status)?.label ?? status

export const statusBadgeVariant = (status: ProjectStatus): BadgeProps['variant'] => {
  switch (status) {
    case 'planning':
      return 'secondary'
    case 'active':
      return 'success'
    case 'at-risk':
      return 'warning'
    case 'done':
      return 'outline'
  }
}

export const isProjectStatus = (value: string): value is ProjectStatus =>
  statusOptions.some(option => option.value === value)

const currency = new Intl.NumberFormat('en-US', {
  currency: 'USD',
  maximumFractionDigits: 0,
  style: 'currency'
})

const compactCurrency = new Intl.NumberFormat('en-US', {
  currency: 'USD',
  maximumFractionDigits: 1,
  notation: 'compact',
  style: 'currency'
})

export const formatCurrency = (value: number): string => currency.format(value)

export const formatCompactCurrency = (value: number): string => compactCurrency.format(value)

/** Parses a YYYY-MM-DD string as a local calendar date. */
export const parseDateOnly = (value: string): Date => {
  const [year = 0, month = 1, day = 1] = value.split('-').map(Number)

  return new Date(year, month - 1, day)
}

const dateFormat = new Intl.DateTimeFormat('en-US', { day: 'numeric', month: 'short', year: 'numeric' })

export const formatDueDate = (value: string): string => dateFormat.format(parseDateOnly(value))

const dateTimeFormat = new Intl.DateTimeFormat('en-US', { dateStyle: 'medium', timeStyle: 'short' })

export const formatDateTime = (value: string): string => dateTimeFormat.format(new Date(value))

const relative = new Intl.RelativeTimeFormat('en-US', { numeric: 'auto' })

const units: { limit: number; seconds: number; unit: Intl.RelativeTimeFormatUnit }[] = [
  { limit: 60, seconds: 1, unit: 'second' },
  { limit: 3600, seconds: 60, unit: 'minute' },
  { limit: 86400, seconds: 3600, unit: 'hour' },
  { limit: 604800, seconds: 86400, unit: 'day' },
  { limit: 2629800, seconds: 604800, unit: 'week' },
  { limit: 31557600, seconds: 2629800, unit: 'month' },
  { limit: Number.POSITIVE_INFINITY, seconds: 31557600, unit: 'year' }
]

export const formatRelativeTime = (value: string, now: number = Date.now()): string => {
  const diffSeconds = (new Date(value).getTime() - now) / 1000
  const absolute = Math.abs(diffSeconds)
  const match = units.find(entry => absolute < entry.limit) ?? units[units.length - 1]

  if (!match || absolute < 45) return 'just now'

  return relative.format(Math.round(diffSeconds / match.seconds), match.unit)
}
