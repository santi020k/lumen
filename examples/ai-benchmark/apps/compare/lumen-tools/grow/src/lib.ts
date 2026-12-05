import type { Member, Project, ProjectStatus } from './data'

export type Route = 'dashboard' | 'projects' | 'team' | 'settings'
export type ThemePreference = 'light' | 'dark' | 'system'
export type Density = 'comfortable' | 'compact'
export type BadgeVariant = 'default' | 'secondary' | 'outline' | 'destructive' | 'success' | 'warning'

export const routes: ReadonlyArray<{ id: Route; label: string }> = [
  { id: 'dashboard', label: 'Dashboard' },
  { id: 'projects', label: 'Projects' },
  { id: 'team', label: 'Team' },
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

export type AccessLevel = 'admin' | 'editor' | 'viewer'
export type MemberStatus = 'active' | 'pending'

export interface TeamMember extends Member {
  access: AccessLevel
  email: string
  status: MemberStatus
}

export const accessOptions: ReadonlyArray<{ value: AccessLevel; label: string }> = [
  { value: 'admin', label: 'Admin' },
  { value: 'editor', label: 'Editor' },
  { value: 'viewer', label: 'Viewer' }
]

export const isAccessLevel = (value: string): value is AccessLevel =>
  accessOptions.some(option => option.value === value)

export const accessLabel = (access: AccessLevel): string =>
  accessOptions.find(option => option.value === access)?.label ?? access

export const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

/** Builds a work email for a seed member from their first name, without accents. */
const seedEmail = (member: Member): string => {
  const first = member.name.split(' ')[0] ?? member.id

  return `${first.normalize('NFD').replace(/[̀-ͯ]/g, '').toLocaleLowerCase()}@fieldnote.example`
}

/** Up to two initials from the local part of an email, such as "jo.doe@example.com" to "JD". */
export const initialsFromEmail = (email: string): string => {
  const local = email.split('@')[0] ?? ''
  const parts = local.split(/[._+-]+/).filter(Boolean)
  const letters = parts.length > 1 ? `${parts[0]?.[0] ?? ''}${parts[1]?.[0] ?? ''}` : local.slice(0, 2)

  return letters.toLocaleUpperCase() || '?'
}

/** Copies the seed members into editable team records; the first member is the workspace admin. */
export const createTeam = (members: readonly Member[]): TeamMember[] =>
  members.map((member, index) => ({
    ...member,
    access: index === 0 ? 'admin' : 'editor',
    email: seedEmail(member),
    status: 'active'
  }))

export const createId = (): string =>
  typeof crypto !== 'undefined' && 'randomUUID' in crypto
    ? crypto.randomUUID()
    : `p-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`
