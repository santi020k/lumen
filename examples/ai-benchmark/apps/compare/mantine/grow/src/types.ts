import type { Member } from './data'

export type PageId = 'dashboard' | 'projects' | 'team' | 'settings'

export type AccessLevel = 'admin' | 'editor' | 'viewer'

export type MemberStatus = 'active' | 'pending'

/** A workspace member: a seed member, or a person who was invited and has not joined yet. */
export interface TeamMember extends Member {
  email: string | null
  access: AccessLevel
  status: MemberStatus
}

export interface Profile {
  name: string
  email: string
}

export type NotificationKey = 'projectUpdates' | 'budgetAlerts' | 'mentions' | 'weeklyDigest' | 'productNews'

export type NotificationPreferences = Record<NotificationKey, boolean>
