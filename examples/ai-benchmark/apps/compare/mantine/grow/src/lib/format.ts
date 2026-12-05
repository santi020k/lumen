import type { ProjectStatus } from '../data'
import type { AccessLevel } from '../types'

const currencyFormatter = new Intl.NumberFormat('en-US', {
  style: 'currency',
  currency: 'USD',
  maximumFractionDigits: 0
})

const dateFormatter = new Intl.DateTimeFormat('en-US', {
  month: 'short',
  day: 'numeric',
  year: 'numeric'
})

const dateTimeFormatter = new Intl.DateTimeFormat('en-US', {
  dateStyle: 'medium',
  timeStyle: 'short'
})

const relativeFormatter = new Intl.RelativeTimeFormat('en', { numeric: 'auto' })

export function formatCurrency(value: number): string {
  return currencyFormatter.format(value)
}

/** Parses a `YYYY-MM-DD` string as a local calendar date. */
export function parseDateOnly(value: string): Date {
  const [year = 0, month = 1, day = 1] = value.split('-').map(Number)
  return new Date(year, month - 1, day)
}

export function formatDate(value: string): string {
  return dateFormatter.format(parseDateOnly(value))
}

export function formatDateTime(value: string): string {
  return dateTimeFormatter.format(new Date(value))
}

const RELATIVE_UNITS: { unit: Intl.RelativeTimeFormatUnit; seconds: number }[] = [
  { unit: 'year', seconds: 60 * 60 * 24 * 365 },
  { unit: 'month', seconds: 60 * 60 * 24 * 30 },
  { unit: 'week', seconds: 60 * 60 * 24 * 7 },
  { unit: 'day', seconds: 60 * 60 * 24 },
  { unit: 'hour', seconds: 60 * 60 },
  { unit: 'minute', seconds: 60 }
]

export function formatRelativeTime(value: string, now: Date = new Date()): string {
  const diffSeconds = (new Date(value).getTime() - now.getTime()) / 1000

  for (const { unit, seconds } of RELATIVE_UNITS) {
    if (Math.abs(diffSeconds) >= seconds) {
      return relativeFormatter.format(Math.round(diffSeconds / seconds), unit)
    }
  }

  return 'just now'
}

export const STATUS_LABELS: Record<ProjectStatus, string> = {
  planning: 'Planning',
  active: 'Active',
  'at-risk': 'At risk',
  done: 'Done'
}

export const STATUS_COLORS: Record<ProjectStatus, string> = {
  planning: 'gray',
  active: 'indigo',
  'at-risk': 'yellow',
  done: 'green'
}

export const STATUS_OPTIONS: { value: ProjectStatus; label: string }[] = [
  { value: 'planning', label: STATUS_LABELS.planning },
  { value: 'active', label: STATUS_LABELS.active },
  { value: 'at-risk', label: STATUS_LABELS['at-risk'] },
  { value: 'done', label: STATUS_LABELS.done }
]

export function isProjectStatus(value: string | null): value is ProjectStatus {
  return value === 'planning' || value === 'active' || value === 'at-risk' || value === 'done'
}

export const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/

export const ACCESS_LABELS: Record<AccessLevel, string> = {
  admin: 'Admin',
  editor: 'Editor',
  viewer: 'Viewer'
}

export const ACCESS_LEVELS: AccessLevel[] = ['admin', 'editor', 'viewer']

export function isAccessLevel(value: string | null): value is AccessLevel {
  return value === 'admin' || value === 'editor' || value === 'viewer'
}
