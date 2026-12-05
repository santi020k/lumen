import type { Member } from '../data'
import type { AccessLevel, InviteInput, TeamMember } from '../types'

export const ACCESS_LEVELS: AccessLevel[] = ['admin', 'editor', 'viewer']

export const ACCESS_LABELS: Record<AccessLevel, string> = {
  admin: 'Admin',
  editor: 'Editor',
  viewer: 'Viewer'
}

export const ACCESS_DESCRIPTIONS: Record<AccessLevel, string> = {
  admin: 'Manage members, settings and every project.',
  editor: 'Create and edit projects, but not manage members.',
  viewer: 'View projects and progress without making changes.'
}

/** Seed members don't carry an access level; give the product lead admin rights. */
const SEED_ACCESS: Record<string, AccessLevel> = {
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

export function createSeedTeam(members: Member[]): TeamMember[] {
  return members.map((member) => ({
    ...member,
    email: emailFromName(member.name),
    access: SEED_ACCESS[member.id] ?? 'editor',
    status: 'active'
  }))
}

function initialsFromEmail(email: string): string {
  const local = email.split('@')[0] ?? ''
  const parts = local.split(/[._+-]+/).filter((part) => part !== '')
  const letters =
    parts.length >= 2 ? `${parts[0]?.charAt(0) ?? ''}${parts[1]?.charAt(0) ?? ''}` : local.slice(0, 2)
  return letters.toUpperCase() || '?'
}

export function createPendingMember(input: InviteInput, id: string): TeamMember {
  const email = input.email.trim()
  return {
    id,
    name: email,
    role: '',
    initials: initialsFromEmail(email),
    email,
    access: input.access,
    status: 'pending'
  }
}
