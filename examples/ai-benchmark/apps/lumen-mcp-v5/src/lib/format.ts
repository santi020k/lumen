import type { Member, ProjectStatus } from '../data'

export type BadgeTone = 'default' | 'secondary' | 'outline' | 'destructive' | 'success' | 'warning'

export const statusOptions: { value: ProjectStatus, label: string, tone: BadgeTone }[] = [
  { value: 'planning', label: 'Planning', tone: 'outline' },
  { value: 'active', label: 'Active', tone: 'default' },
  { value: 'at-risk', label: 'At risk', tone: 'warning' },
  { value: 'done', label: 'Done', tone: 'success' }
]

export function statusLabel(status: ProjectStatus): string {
  return statusOptions.find(option => option.value === status)?.label ?? status
}

export function statusTone(status: ProjectStatus): BadgeTone {
  return statusOptions.find(option => option.value === status)?.tone ?? 'secondary'
}

export function isProjectStatus(value: string): value is ProjectStatus {
  return statusOptions.some(option => option.value === value)
}

const currencyFormatter = new Intl.NumberFormat('en-US', {
  style: 'currency',
  currency: 'USD',
  maximumFractionDigits: 0
})

export function formatCurrency(value: number): string {
  return currencyFormatter.format(value)
}

const dateFormatter = new Intl.DateTimeFormat('en-US', {
  month: 'short',
  day: 'numeric',
  year: 'numeric'
})

/** Parses a YYYY-MM-DD string as a local calendar date. */
export function parseDateOnly(value: string): Date | null {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value)

  if (!match) return null

  const [, year, month, day] = match

  return new Date(Number(year), Number(month) - 1, Number(day))
}

export function formatDate(value: string): string {
  const date = parseDateOnly(value)

  return date ? dateFormatter.format(date) : value
}

const relativeFormatter = new Intl.RelativeTimeFormat('en', { numeric: 'auto' })

const relativeUnits: [Intl.RelativeTimeFormatUnit, number][] = [
  ['year', 31_536_000],
  ['month', 2_592_000],
  ['week', 604_800],
  ['day', 86_400],
  ['hour', 3_600],
  ['minute', 60]
]

export function formatRelativeTime(iso: string, now: number = Date.now()): string {
  const seconds = Math.round((new Date(iso).getTime() - now) / 1000)

  for (const [unit, size] of relativeUnits) {
    if (Math.abs(seconds) >= size) return relativeFormatter.format(Math.round(seconds / size), unit)
  }

  return 'just now'
}

const absoluteFormatter = new Intl.DateTimeFormat('en-US', {
  dateStyle: 'medium',
  timeStyle: 'short'
})

export function formatDateTime(iso: string): string {
  return absoluteFormatter.format(new Date(iso))
}

export function memberName(members: Member[], id: string): string {
  return members.find(member => member.id === id)?.name ?? 'Unassigned'
}
