import type { ProjectStatus } from './data'

export const statusLabels: Record<ProjectStatus, string> = {
  planning: 'Planning',
  active: 'Active',
  'at-risk': 'At risk',
  done: 'Done'
}

export const statusVariants: Record<ProjectStatus, 'secondary' | 'default' | 'warning' | 'success'> = {
  planning: 'secondary',
  active: 'default',
  'at-risk': 'warning',
  done: 'success'
}

export const statusOptions = (Object.keys(statusLabels) as ProjectStatus[]).map(value => ({
  value,
  label: statusLabels[value]
}))

export const isStatus = (value: string): value is ProjectStatus => value in statusLabels

const dateFormat = new Intl.DateTimeFormat('en-US', { dateStyle: 'medium', timeZone: 'UTC' })
export const formatDate = (iso: string): string => dateFormat.format(new Date(`${iso}T00:00:00Z`))

const moneyFormat = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', maximumFractionDigits: 0 })
export const formatMoney = (n: number): string => moneyFormat.format(n)

// Demo reference "now" so the seed activity reads sensibly.
const REFERENCE_NOW = Date.parse('2026-12-05T12:00:00Z')
const rtf = new Intl.RelativeTimeFormat('en', { numeric: 'auto' })

export const relativeTime = (iso: string): string => {
  const minutes = Math.round((Date.parse(iso) - REFERENCE_NOW) / 60000)
  if (Math.abs(minutes) < 60) return rtf.format(minutes, 'minute')
  const hours = Math.round(minutes / 60)
  if (Math.abs(hours) < 24) return rtf.format(hours, 'hour')
  return rtf.format(Math.round(hours / 24), 'day')
}

export type Page = 'dashboard' | 'projects' | 'team' | 'settings'

export type Access = 'admin' | 'editor' | 'viewer'

export const accessLabels: Record<Access, string> = { admin: 'Admin', editor: 'Editor', viewer: 'Viewer' }

export const accessOptions = (Object.keys(accessLabels) as Access[]).map(value => ({
  value,
  label: accessLabels[value]
}))

export const isAccess = (value: string): value is Access => value in accessLabels

export interface TeamMember {
  id: string
  name: string
  role: string
  initials: string
  access: Access
  pending: boolean
}
export type ThemeMode = 'light' | 'dark' | 'system'
export type Density = 'comfortable' | 'compact'
