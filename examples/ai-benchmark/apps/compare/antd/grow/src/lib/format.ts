import type { ProjectStatus } from '../data'
import { parseISODate } from './datePicker'

const currency = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', maximumFractionDigits: 0 })
const compactCurrency = new Intl.NumberFormat('en-US', {
  style: 'currency',
  currency: 'USD',
  notation: 'compact',
  maximumFractionDigits: 1
})
const dateFormat = new Intl.DateTimeFormat('en-US', { month: 'short', day: 'numeric', year: 'numeric' })
const dateTimeFormat = new Intl.DateTimeFormat('en-US', { dateStyle: 'medium', timeStyle: 'short' })
const relative = new Intl.RelativeTimeFormat('en-US', { numeric: 'auto' })

export const formatCurrency = (value: number): string => currency.format(value)
export const formatCompactCurrency = (value: number): string => compactCurrency.format(value)

export const formatDueDate = (isoDate: string): string => dateFormat.format(parseISODate(isoDate))

export const formatDateTime = (iso: string): string => dateTimeFormat.format(new Date(iso))

const UNITS: [Intl.RelativeTimeFormatUnit, number][] = [
  ['year', 31_536_000],
  ['month', 2_592_000],
  ['week', 604_800],
  ['day', 86_400],
  ['hour', 3_600],
  ['minute', 60]
]

export const formatRelativeTime = (iso: string, now: number = Date.now()): string => {
  const seconds = Math.round((new Date(iso).getTime() - now) / 1000)
  for (const [unit, size] of UNITS) {
    if (Math.abs(seconds) >= size) return relative.format(Math.round(seconds / size), unit)
  }
  return 'just now'
}

export const isOverdue = (isoDate: string, status: ProjectStatus): boolean => {
  if (status === 'done') return false
  const today = new Date()
  today.setHours(0, 0, 0, 0)
  return parseISODate(isoDate).getTime() < today.getTime()
}

export const STATUS_META: Record<ProjectStatus, { label: string; badge: 'default' | 'processing' | 'warning' | 'success' }> = {
  planning: { label: 'Planning', badge: 'default' },
  active: { label: 'Active', badge: 'processing' },
  'at-risk': { label: 'At risk', badge: 'warning' },
  done: { label: 'Done', badge: 'success' }
}

export const STATUS_OPTIONS: { value: ProjectStatus; label: string }[] = (
  Object.keys(STATUS_META) as ProjectStatus[]
).map((value) => ({ value, label: STATUS_META[value].label }))
