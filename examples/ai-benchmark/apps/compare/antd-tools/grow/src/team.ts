import type { BadgeProps } from 'antd'
import type { Member } from './data'

export type AccessLevel = 'admin' | 'editor' | 'viewer'
export type MemberStatus = 'active' | 'pending'

export interface TeamMember extends Member {
  access: AccessLevel
  status: MemberStatus
  email?: string
}

export const ACCESS_META: Record<AccessLevel, { label: string; description: string }> = {
  admin: { label: 'Admin', description: 'Manage members, settings and every project.' },
  editor: { label: 'Editor', description: 'Create and edit projects.' },
  viewer: { label: 'Viewer', description: 'View projects and dashboards only.' }
}

export const ACCESS_OPTIONS = (Object.keys(ACCESS_META) as AccessLevel[]).map((value) => ({
  value,
  label: `${ACCESS_META[value].label} — ${ACCESS_META[value].description}`
}))

export const MEMBER_STATUS_META: Record<MemberStatus, { label: string; badge: NonNullable<BadgeProps['status']> }> = {
  active: { label: 'Active', badge: 'success' },
  pending: { label: 'Pending', badge: 'warning' }
}

const SEED_ACCESS: Record<string, AccessLevel> = {
  m1: 'admin',
  m6: 'viewer'
}

/** Copies the read-only seed members into editable team records. */
export function seedTeam(members: Member[]): TeamMember[] {
  return members.map((m) => ({ ...m, access: SEED_ACCESS[m.id] ?? 'editor', status: 'active' }))
}

/** Two-letter initials from the local part of an email address. */
export function initialsFromEmail(email: string): string {
  const local = email.split('@')[0] ?? ''
  const letters = local.replace(/[^a-z0-9]/gi, '')
  return (letters.slice(0, 2) || '?').toUpperCase()
}
