import type { Member } from '@/data'

export type AccessLevel = 'admin' | 'editor' | 'viewer'
export type MemberStatus = 'active' | 'pending'

export interface TeamMember {
  id: string
  name: string
  /** Job role. Unknown for people who have not accepted their invitation yet. */
  role: string | null
  initials: string
  email: string | null
  access: AccessLevel
  status: MemberStatus
}

export const accessOrder: readonly AccessLevel[] = ['admin', 'editor', 'viewer']

export const accessLabels: Record<AccessLevel, string> = {
  admin: 'Admin',
  editor: 'Editor',
  viewer: 'Viewer'
}

export const accessDescriptions: Record<AccessLevel, string> = {
  admin: 'Manage members, projects and settings.',
  editor: 'Create and edit projects.',
  viewer: 'View projects and activity.'
}

export function isAccessLevel(value: string): value is AccessLevel {
  return (accessOrder as readonly string[]).includes(value)
}

export const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

/** Seed access levels; the seed data has no permissions, so the product lead is the admin. */
const seedAccess: Partial<Record<string, AccessLevel>> = {
  m1: 'admin',
  m5: 'viewer'
}

export function toTeamMembers(list: readonly Member[]): TeamMember[] {
  return list.map((member) => ({
    id: member.id,
    name: member.name,
    role: member.role,
    initials: member.initials,
    email: null,
    access: seedAccess[member.id] ?? 'editor',
    status: 'active'
  }))
}

/** Two-letter initials from the local part of an email, e.g. `jo.smith@x.com` → `JS`. */
export function initialsFromEmail(email: string): string {
  const local = email.split('@')[0] ?? email
  const parts = local.split(/[._\-+]+/).filter(Boolean)
  const letters =
    parts.length >= 2 ? `${parts[0]?.[0] ?? ''}${parts[1]?.[0] ?? ''}` : local.slice(0, 2)

  return (letters || '?').toUpperCase()
}
