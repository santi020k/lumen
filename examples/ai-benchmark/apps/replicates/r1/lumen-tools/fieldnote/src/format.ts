import type { Member, ProjectStatus } from './data'

export const statusLabels: Record<ProjectStatus, string> = {
  planning: 'Planning',
  active: 'Active',
  'at-risk': 'At risk',
  done: 'Done'
}

export const statusOptions = [
  { value: 'planning', label: 'Planning' },
  { value: 'active', label: 'Active' },
  { value: 'at-risk', label: 'At risk' },
  { value: 'done', label: 'Done' }
]

export const isStatus = (value: string): value is ProjectStatus => value in statusLabels

export const statusVariant: Record<ProjectStatus, 'default' | 'secondary' | 'success' | 'warning'> = {
  planning: 'secondary',
  active: 'default',
  'at-risk': 'warning',
  done: 'success'
}

const currency = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', maximumFractionDigits: 0 })
export const formatMoney = (n: number): string => currency.format(n)

const dateFmt = new Intl.DateTimeFormat('en-US', { dateStyle: 'medium', timeZone: 'UTC' })
export const formatDate = (iso: string): string => dateFmt.format(new Date(`${iso}T00:00:00Z`))

const rtf = new Intl.RelativeTimeFormat('en', { numeric: 'auto' })
export function relativeTime(iso: string, now: number = Date.now()): string {
  const seconds = Math.round((new Date(iso).getTime() - now) / 1000)
  const units: [Intl.RelativeTimeFormatUnit, number][] = [
    ['day', 86400],
    ['hour', 3600],
    ['minute', 60]
  ]
  for (const [unit, size] of units) {
    if (Math.abs(seconds) >= size) return rtf.format(Math.round(seconds / size), unit)
  }
  return rtf.format(seconds, 'second')
}

export const memberName = (members: Member[], id: string): string =>
  members.find(m => m.id === id)?.name ?? 'Unknown'
