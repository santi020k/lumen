import type { Member, ProjectStatus } from './data'

export type Route = 'dashboard' | 'projects' | 'settings'
export type ThemePreference = 'light' | 'dark' | 'system'
export type Density = 'comfortable' | 'compact'

export const routes: ReadonlyArray<{ id: Route; label: string }> = [
  { id: 'dashboard', label: 'Dashboard' },
  { id: 'projects', label: 'Projects' },
  { id: 'settings', label: 'Settings' }
]

export const parseRoute = (hash: string): Route => {
  const id = hash.replace(/^#\/?/u, '')
  return id === 'projects' || id === 'settings' ? id : 'dashboard'
}

export const statusOptions: ReadonlyArray<{ value: ProjectStatus; label: string }> = [
  { value: 'planning', label: 'Planning' },
  { value: 'active', label: 'Active' },
  { value: 'at-risk', label: 'At risk' },
  { value: 'done', label: 'Done' }
]

export const isProjectStatus = (value: string): value is ProjectStatus =>
  statusOptions.some(option => option.value === value)

export const statusLabel = (status: ProjectStatus): string =>
  statusOptions.find(option => option.value === status)?.label ?? status

export type BadgeVariant = 'default' | 'secondary' | 'success' | 'warning'

export const statusBadge: Record<ProjectStatus, BadgeVariant> = {
  planning: 'secondary',
  active: 'default',
  'at-risk': 'warning',
  done: 'success'
}

const currency = new Intl.NumberFormat('en-US', {
  style: 'currency',
  currency: 'USD',
  maximumFractionDigits: 0
})

export const formatCurrency = (value: number): string => currency.format(value)

const dateFormat = new Intl.DateTimeFormat('en-US', {
  month: 'short',
  day: 'numeric',
  year: 'numeric',
  timeZone: 'UTC'
})

export const formatDate = (isoDate: string): string => {
  const date = new Date(`${isoDate}T00:00:00Z`)
  return Number.isNaN(date.getTime()) ? isoDate : dateFormat.format(date)
}

const relative = new Intl.RelativeTimeFormat('en-US', { numeric: 'auto' })

const units: ReadonlyArray<[Intl.RelativeTimeFormatUnit, number]> = [
  ['year', 31_536_000],
  ['month', 2_592_000],
  ['week', 604_800],
  ['day', 86_400],
  ['hour', 3_600],
  ['minute', 60]
]

export const formatRelative = (iso: string, now: number = Date.now()): string => {
  const seconds = Math.round((new Date(iso).getTime() - now) / 1000)
  for (const [unit, size] of units) {
    if (Math.abs(seconds) >= size) return relative.format(Math.round(seconds / size), unit)
  }
  return 'just now'
}

export const memberById = (list: readonly Member[], id: string): Member | undefined =>
  list.find(member => member.id === id)
