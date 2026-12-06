import type { Member } from '../data'

export type AccessLevel = 'admin' | 'editor' | 'viewer'

export type MemberStatus = 'active' | 'pending'

/** A seed member plus the workspace details the Team page manages in memory. */
export interface TeamMember extends Member {
  access: AccessLevel
  status: MemberStatus
  /** Only known for people invited during this session. */
  email?: string
}

export const accessOrder: AccessLevel[] = ['admin', 'editor', 'viewer']

export const accessLabels: Record<AccessLevel, string> = {
  admin: 'Admin',
  editor: 'Editor',
  viewer: 'Viewer'
}

export const accessDescriptions: Record<AccessLevel, string> = {
  admin: 'Manage members, billing and every project.',
  editor: 'Create and edit projects.',
  viewer: 'View projects and reports.'
}

export function isAccessLevel(value: string): value is AccessLevel {
  return value === 'admin' || value === 'editor' || value === 'viewer'
}

const seedAccess: Record<string, AccessLevel> = { m1: 'admin', m6: 'viewer' }

export function toTeamMembers(members: Member[]): TeamMember[] {
  return members.map((m) => ({ ...m, access: seedAccess[m.id] ?? 'editor', status: 'active' }))
}

/** Two-letter initials from the part of an email address before the @. */
export function initialsFromEmail(email: string): string {
  const local = email.split('@')[0] ?? ''
  const parts = local.split(/[._-]+/).filter(Boolean)
  const letters =
    parts.length >= 2 ? `${parts[0]?.[0] ?? ''}${parts[1]?.[0] ?? ''}` : local.replace(/[^a-z0-9]/gi, '').slice(0, 2)
  return (letters || '?').toUpperCase()
}

export const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
