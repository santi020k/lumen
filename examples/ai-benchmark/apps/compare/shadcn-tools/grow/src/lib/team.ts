import type { Member } from '@/data'

export type AccessLevel = 'admin' | 'editor' | 'viewer'

export const accessOrder: AccessLevel[] = ['admin', 'editor', 'viewer']

export const accessLabels: Record<AccessLevel, string> = {
  admin: 'Admin',
  editor: 'Editor',
  viewer: 'Viewer'
}

export const accessDescriptions: Record<AccessLevel, string> = {
  admin: 'Can manage projects, members and workspace settings.',
  editor: 'Can create and edit projects, but not manage members.',
  viewer: 'Can see projects and activity, but not change them.'
}

export function isAccessLevel(value: unknown): value is AccessLevel {
  return typeof value === 'string' && (accessOrder as string[]).includes(value)
}

export interface TeamMember {
  id: string
  name: string
  /** Job role, e.g. "Engineer". Empty for invitations that haven't been accepted yet. */
  role: string
  initials: string
  access: AccessLevel
  /** Email address, known for invited members. */
  email?: string
  pending: boolean
}

const seedAccess: Record<string, AccessLevel> = {
  m1: 'admin',
  m5: 'viewer'
}

export function toTeamMembers(members: Member[]): TeamMember[] {
  return members.map((m) => ({
    id: m.id,
    name: m.name,
    role: m.role,
    initials: m.initials,
    access: seedAccess[m.id] ?? 'editor',
    pending: false
  }))
}

/** Two-letter initials from the part of an email address before the @. */
export function initialsFromEmail(email: string): string {
  const local = email.split('@')[0] ?? ''
  const letters = local.replace(/[^\p{L}\p{N}]/gu, '')
  return (letters.slice(0, 2) || '?').toUpperCase()
}
