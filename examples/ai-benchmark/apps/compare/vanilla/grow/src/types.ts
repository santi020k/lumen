import type { Member, ProjectStatus } from './data'

export type Route = 'dashboard' | 'projects' | 'team' | 'settings'
export type ThemePreference = 'light' | 'dark' | 'system'
export type ResolvedTheme = 'light' | 'dark'
export type Density = 'comfortable' | 'compact'

export interface Profile {
  name: string
  email: string
}

export type NotificationKey = 'mentions' | 'dueSoon' | 'budget' | 'statusChanges' | 'weeklyDigest'
export type NotificationPrefs = Record<NotificationKey, boolean>

export interface ProjectInput {
  name: string
  ownerId: string
  status: ProjectStatus
  dueDate: string
  budget: number
  description: string
}

export type StatusFilter = 'all' | ProjectStatus
export type SortDirection = 'asc' | 'desc'

export type AccessLevel = 'admin' | 'editor' | 'viewer'
export type MemberStatus = 'active' | 'pending'

export interface TeamMember extends Member {
  email: string
  access: AccessLevel
  status: MemberStatus
}

export interface InviteInput {
  email: string
  access: AccessLevel
  message: string
}
