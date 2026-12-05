import type { Member, ProjectStatus } from './data'

export type Page = 'dashboard' | 'projects' | 'team' | 'settings'

export type AccessLevel = 'admin' | 'editor' | 'viewer'

export const ACCESS_OPTIONS: { value: AccessLevel; label: string; description: string }[] = [
  { value: 'admin', label: 'Admin', description: 'Manage members, billing and every project.' },
  { value: 'editor', label: 'Editor', description: 'Create and edit projects.' },
  { value: 'viewer', label: 'Viewer', description: 'See projects without changing them.' }
]

export function accessLabel(access: AccessLevel): string {
  return ACCESS_OPTIONS.find((option) => option.value === access)?.label ?? access
}

/** A workspace member; invited people stay `pending` and have no name or job role yet. */
export interface TeamMember {
  id: string
  name: string
  role: string | null
  email: string
  access: AccessLevel
  status: 'active' | 'pending'
}

export function teamMemberFromSeed(member: Member, access: AccessLevel): TeamMember {
  const handle = member.name
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/\s+/g, '.')
  return { id: member.id, name: member.name, role: member.role, email: `${handle}@fieldnote.app`, access, status: 'active' }
}

export type Density = 'comfortable' | 'compact'

export interface Profile {
  name: string
  email: string
}

export type NotificationKey = 'mentions' | 'statusChanges' | 'budgetAlerts' | 'weeklyDigest' | 'productNews'

export type NotificationSettings = Record<NotificationKey, boolean>

export const STATUS_OPTIONS: { value: ProjectStatus; label: string; color: string }[] = [
  { value: 'planning', label: 'Planning', color: 'gray' },
  { value: 'active', label: 'Active', color: 'blue' },
  { value: 'at-risk', label: 'At risk', color: 'yellow' },
  { value: 'done', label: 'Done', color: 'green' }
]

export function isProjectStatus(value: string): value is ProjectStatus {
  return STATUS_OPTIONS.some((option) => option.value === value)
}
