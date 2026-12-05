import type { BadgeProps } from 'antd'
import type { Member, ProjectStatus } from './data'

export const STATUS_META: Record<ProjectStatus, { label: string; badge: NonNullable<BadgeProps['status']> }> = {
  planning: { label: 'Planning', badge: 'default' },
  active: { label: 'Active', badge: 'processing' },
  'at-risk': { label: 'At risk', badge: 'warning' },
  done: { label: 'Done', badge: 'success' }
}

export const STATUS_OPTIONS = (Object.keys(STATUS_META) as ProjectStatus[]).map((value) => ({
  value,
  label: STATUS_META[value].label
}))

const currency = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', maximumFractionDigits: 0 })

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

const relative = new Intl.RelativeTimeFormat('en', { numeric: 'auto' })
const UNITS: [Intl.RelativeTimeFormatUnit, number][] = [
  ['year', 365 * 24 * 3600],
  ['month', 30 * 24 * 3600],
  ['week', 7 * 24 * 3600],
  ['day', 24 * 3600],
  ['hour', 3600],
  ['minute', 60]
]

export function formatRelative(iso: string, now: number = Date.now()): string {
  const seconds = Math.round((new Date(iso).getTime() - now) / 1000)
  for (const [unit, size] of UNITS) {
    if (Math.abs(seconds) >= size) return relative.format(Math.round(seconds / size), unit)
  }
  return 'just now'
}

export function formatAbsolute(iso: string): string {
  return new Intl.DateTimeFormat('en-US', { dateStyle: 'medium', timeStyle: 'short' }).format(new Date(iso))
}

// Avatar background colours; each gives at least 4.5:1 contrast with white initials.
const AVATAR_COLORS = ['#1d4ed8', '#7c3aed', '#b45309', '#047857', '#be123c', '#0e7490']

export function avatarColor(member: Member | undefined): string {
  if (!member) return '#595959'
  const index = Number(member.id.replace(/\D/g, '')) || 0
  return AVATAR_COLORS[index % AVATAR_COLORS.length] ?? '#595959'
}

export function makeId(prefix: string): string {
  return `${prefix}${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`
}
