import type { Member } from './data'

export type AccessLevel = 'admin' | 'editor' | 'viewer'

export interface TeamMember extends Member {
  email: string
  access: AccessLevel
  /** Invited people who have not accepted yet. */
  pending: boolean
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
  viewer: 'View projects and activity without making changes.'
}

export function isAccessLevel(value: string): value is AccessLevel {
  return (accessOrder as string[]).includes(value)
}

const seedAccess: Record<string, AccessLevel> = {
  m1: 'admin',
  m5: 'viewer'
}

function emailFromName(name: string): string {
  const local = name
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .trim()
    .split(/\s+/)
    .join('.')
  return `${local}@fieldnote.app`
}

/** Builds the editable team list from the read-only seed members. */
export function seedTeam(members: Member[]): TeamMember[] {
  return members.map((m) => ({
    ...m,
    email: emailFromName(m.name),
    access: seedAccess[m.id] ?? 'editor',
    pending: false
  }))
}

/** Initials for an invited person, derived from the local part of their email. */
export function initialsFromEmail(email: string): string {
  const local = email.split('@')[0] ?? ''
  const parts = local.split(/[._-]+/).filter(Boolean)
  const letters = parts.length > 1 ? `${parts[0]?.[0] ?? ''}${parts[1]?.[0] ?? ''}` : local.slice(0, 2)
  return letters.toUpperCase() || '?'
}
