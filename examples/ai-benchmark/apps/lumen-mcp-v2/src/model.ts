import type { BadgeProps } from '@santi020k/lumen-react'
import { members, type Member, type Project, type ProjectStatus } from './data'

export type View = 'dashboard' | 'projects' | 'settings'
export type ThemePreference = 'light' | 'dark' | 'system'
export type ResolvedTheme = 'light' | 'dark'
export type Density = 'comfortable' | 'compact'

export const views: ReadonlyArray<{ id: View; label: string }> = [
  { id: 'dashboard', label: 'Dashboard' },
  { id: 'projects', label: 'Projects' },
  { id: 'settings', label: 'Settings' }
]

export const isView = (value: string): value is View =>
  views.some(view => view.id === value)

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

type BadgeVariant = NonNullable<BadgeProps['variant']>

const statusVariants: Record<ProjectStatus, BadgeVariant> = {
  planning: 'secondary',
  active: 'default',
  'at-risk': 'warning',
  done: 'success'
}

export const statusBadgeVariant = (status: ProjectStatus): BadgeVariant => statusVariants[status]

const unknownMember: Member = { id: 'unknown', name: 'Unassigned', role: '', initials: '?' }

export const findMember = (id: string): Member =>
  members.find(member => member.id === id) ?? unknownMember

export interface ProjectDraft {
  name: string
  ownerId: string
  status: ProjectStatus
  dueDate: string
  budget: string
  description: string
}

export const emptyDraft = (): ProjectDraft => ({
  name: '',
  ownerId: members[0]?.id ?? '',
  status: 'planning',
  dueDate: '',
  budget: '',
  description: ''
})

export const draftFromProject = (project: Project): ProjectDraft => ({
  name: project.name,
  ownerId: project.ownerId,
  status: project.status,
  dueDate: project.dueDate,
  budget: String(project.budget),
  description: project.description
})

export type DraftErrors = Partial<Record<'name' | 'dueDate' | 'budget', string>>

export const validateDraft = (draft: ProjectDraft): DraftErrors => {
  const errors: DraftErrors = {}
  if (draft.name.trim() === '') errors.name = 'Enter a project name.'
  if (draft.dueDate === '') errors.dueDate = 'Choose a due date.'
  else if (Number.isNaN(Date.parse(draft.dueDate))) errors.dueDate = 'Enter a valid date.'
  if (draft.budget.trim() === '') errors.budget = 'Enter a budget, 0 or more.'
  else {
    const budget = Number(draft.budget)
    if (!Number.isFinite(budget)) errors.budget = 'Budget must be a number.'
    else if (budget < 0) errors.budget = 'Budget must be 0 or more.'
  }
  return errors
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
  const time = Date.parse(isoDate)
  return Number.isNaN(time) ? isoDate : dateFormat.format(time)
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
  const seconds = Math.round((Date.parse(iso) - now) / 1000)
  for (const [unit, size] of units) {
    if (Math.abs(seconds) >= size) return relative.format(Math.round(seconds / size), unit)
  }
  return 'just now'
}

export const isOverBudget = (project: Project): boolean => project.spent > project.budget
