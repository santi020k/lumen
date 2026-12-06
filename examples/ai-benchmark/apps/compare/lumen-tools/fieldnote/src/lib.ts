import type { Member, Project, ProjectStatus } from './data'

export type Route = 'dashboard' | 'projects' | 'settings'
export type ThemePreference = 'light' | 'dark' | 'system'
export type Density = 'comfortable' | 'compact'
export type BadgeVariant = 'default' | 'secondary' | 'outline' | 'destructive' | 'success' | 'warning'

export const routes: ReadonlyArray<{ id: Route; label: string }> = [
  { id: 'dashboard', label: 'Dashboard' },
  { id: 'projects', label: 'Projects' },
  { id: 'settings', label: 'Settings' }
]

export const isRoute = (value: string): value is Route => routes.some(route => route.id === value)

export const readRoute = (hash: string): Route => {
  const id = hash.replace(/^#\/?/, '')

  return isRoute(id) ? id : 'dashboard'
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

export const statusBadgeVariant = (status: ProjectStatus): BadgeVariant => {
  switch (status) {
    case 'active':
      return 'default'
    case 'at-risk':
      return 'warning'
    case 'done':
      return 'success'
    case 'planning':
      return 'secondary'
  }
}

const currencyFormatter = new Intl.NumberFormat('en-US', {
  style: 'currency',
  currency: 'USD',
  maximumFractionDigits: 0
})

export const formatCurrency = (value: number): string => currencyFormatter.format(value)

const dateFormatter = new Intl.DateTimeFormat('en-US', {
  month: 'short',
  day: 'numeric',
  year: 'numeric',
  timeZone: 'UTC'
})

/** Formats an ISO calendar date (YYYY-MM-DD) without shifting it across time zones. */
export const formatDate = (isoDate: string): string => {
  const date = new Date(`${isoDate}T00:00:00Z`)

  return Number.isNaN(date.getTime()) ? isoDate : dateFormatter.format(date)
}

const relativeFormatter = new Intl.RelativeTimeFormat('en', { numeric: 'auto' })

const relativeUnits: ReadonlyArray<{ unit: Intl.RelativeTimeFormatUnit; seconds: number }> = [
  { unit: 'year', seconds: 31_536_000 },
  { unit: 'month', seconds: 2_592_000 },
  { unit: 'week', seconds: 604_800 },
  { unit: 'day', seconds: 86_400 },
  { unit: 'hour', seconds: 3_600 },
  { unit: 'minute', seconds: 60 }
]

export const formatRelativeTime = (iso: string, now: number = Date.now()): string => {
  const diffSeconds = Math.round((new Date(iso).getTime() - now) / 1000)

  for (const { unit, seconds } of relativeUnits) {
    if (Math.abs(diffSeconds) >= seconds) {
      return relativeFormatter.format(Math.round(diffSeconds / seconds), unit)
    }
  }

  return 'just now'
}

export const findMember = (members: readonly Member[], id: string): Member | undefined =>
  members.find(member => member.id === id)

export const isOverBudget = (project: Project): boolean => project.spent > project.budget

export const createId = (): string =>
  typeof crypto !== 'undefined' && 'randomUUID' in crypto
    ? crypto.randomUUID()
    : `p-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`
