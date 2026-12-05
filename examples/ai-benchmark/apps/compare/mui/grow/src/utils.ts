import type { Member, ProjectStatus } from './data'

export const statusLabels: Record<ProjectStatus, string> = {
  planning: 'Planning',
  active: 'Active',
  'at-risk': 'At risk',
  done: 'Done'
}

export const statusOrder: ProjectStatus[] = ['planning', 'active', 'at-risk', 'done']

export function isProjectStatus(value: string): value is ProjectStatus {
  return (statusOrder as string[]).includes(value)
}

const currency = new Intl.NumberFormat('en-US', {
  style: 'currency',
  currency: 'USD',
  maximumFractionDigits: 0
})

const compactCurrency = new Intl.NumberFormat('en-US', {
  style: 'currency',
  currency: 'USD',
  notation: 'compact',
  maximumFractionDigits: 1
})

export function formatCurrency(value: number): string {
  return currency.format(value)
}

export function formatCompactCurrency(value: number): string {
  return compactCurrency.format(value)
}

const dateFormat = new Intl.DateTimeFormat('en-US', {
  month: 'short',
  day: 'numeric',
  year: 'numeric',
  timeZone: 'UTC'
})

/** Formats a YYYY-MM-DD date string without shifting it into the local time zone. */
export function formatDate(isoDate: string): string {
  const parsed = new Date(`${isoDate}T00:00:00Z`)
  return Number.isNaN(parsed.getTime()) ? isoDate : dateFormat.format(parsed)
}

const relative = new Intl.RelativeTimeFormat('en-US', { numeric: 'auto' })

const units: { unit: Intl.RelativeTimeFormatUnit; seconds: number }[] = [
  { unit: 'year', seconds: 31_536_000 },
  { unit: 'month', seconds: 2_592_000 },
  { unit: 'week', seconds: 604_800 },
  { unit: 'day', seconds: 86_400 },
  { unit: 'hour', seconds: 3_600 },
  { unit: 'minute', seconds: 60 }
]

export function formatRelativeTime(iso: string, now: Date = new Date()): string {
  const diffSeconds = (new Date(iso).getTime() - now.getTime()) / 1000
  for (const { unit, seconds } of units) {
    if (Math.abs(diffSeconds) >= seconds) {
      return relative.format(Math.round(diffSeconds / seconds), unit)
    }
  }
  return 'just now'
}

export const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

export function findMember(members: Member[], id: string): Member | undefined {
  return members.find((member) => member.id === id)
}

/** Deterministic avatar background per member, all dark enough for white initials (AA). */
const avatarColors = ['#00695c', '#5e35b1', '#ad1457', '#1565c0', '#8d4e00', '#37474f']

export function avatarColor(id: string): string {
  let hash = 0
  for (const char of id) hash = (hash * 31 + char.charCodeAt(0)) | 0
  return avatarColors[Math.abs(hash) % avatarColors.length] ?? '#37474f'
}
