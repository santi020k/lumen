import type { Project, ProjectStatus } from './data'

export type View = 'dashboard' | 'projects' | 'team' | 'settings'
export type ThemeMode = 'light' | 'dark' | 'system'
export type Density = 'comfortable' | 'compact'

export const views: { key: View; label: string }[] = [
  { key: 'dashboard', label: 'Dashboard' },
  { key: 'projects', label: 'Projects' },
  { key: 'team', label: 'Team' },
  { key: 'settings', label: 'Settings' }
]

export const statusLabels: Record<ProjectStatus, string> = {
  planning: 'Planning',
  active: 'Active',
  'at-risk': 'At risk',
  done: 'Done'
}

export const statusOptions = (Object.keys(statusLabels) as ProjectStatus[]).map((value) => ({
  value,
  label: statusLabels[value]
}))

export type AccessLevel = 'admin' | 'editor' | 'viewer'

export const accessLabels: Record<AccessLevel, string> = {
  admin: 'Admin',
  editor: 'Editor',
  viewer: 'Viewer'
}

export const accessOptions = (Object.keys(accessLabels) as AccessLevel[]).map((value) => ({
  value,
  label: accessLabels[value]
}))

export const isView =(value: string): value is View => views.some((v) => v.key === value)

export const isStatus = (value: string): value is ProjectStatus => value in statusLabels

const currency = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', maximumFractionDigits: 0 })
export const formatMoney = (n: number): string => currency.format(n)

const dateFmt = new Intl.DateTimeFormat('en-US', { dateStyle: 'medium', timeZone: 'UTC' })
export const formatDate = (iso: string): string => dateFmt.format(new Date(`${iso}T00:00:00Z`))

const rtf = new Intl.RelativeTimeFormat('en', { numeric: 'auto' })
export const relativeTime = (iso: string, now: number = Date.now()): string => {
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

export const isOverBudget = (p: Project): boolean => p.spent > p.budget
