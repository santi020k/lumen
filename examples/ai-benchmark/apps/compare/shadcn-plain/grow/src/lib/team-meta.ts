import type { Member } from '@/data'

export type AccessLevel = 'admin' | 'editor' | 'viewer'
export type MemberStatus = 'active' | 'pending'

export interface TeamMember {
  id: string
  name: string
  email: string
  /** Job role, e.g. "Engineer". Empty for invitations that haven't been accepted yet. */
  role: string
  initials: string
  access: AccessLevel
  status: MemberStatus
}

export const accessOptions: ReadonlyArray<{ value: AccessLevel; label: string; description: string }> = [
  { value: 'admin', label: 'Admin', description: 'Manage members, billing and every project.' },
  { value: 'editor', label: 'Editor', description: 'Create and edit projects, but not members.' },
  { value: 'viewer', label: 'Viewer', description: 'See projects and reports without editing.' }
]

export const accessLabels: Record<AccessLevel, string> = {
  admin: 'Admin',
  editor: 'Editor',
  viewer: 'Viewer'
}

/** Badge colour classes; every pair meets WCAG AA contrast in both themes. */
export const pendingBadgeClasses = 'bg-amber-100 text-amber-900 dark:bg-amber-950 dark:text-amber-200'

const seedAccess: Record<string, AccessLevel> = { m1: 'admin' }

function emailFromName(name: string): string {
  const first = name.split(/\s+/)[0] ?? name
  const local = first
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]/g, '')
  return `${local || 'member'}@fieldnote.example`
}

export function createSeedTeam(members: Member[]): TeamMember[] {
  return members.map((m) => ({
    id: m.id,
    name: m.name,
    email: emailFromName(m.name),
    role: m.role,
    initials: m.initials,
    access: seedAccess[m.id] ?? 'editor',
    status: 'active'
  }))
}

/** Two-letter initials for an invitee, derived from the email's local part. */
export function initialsFromEmail(email: string): string {
  const local = email.split('@')[0] ?? ''
  const parts = local.split(/[._+-]+/).filter(Boolean)
  const letters =
    parts.length >= 2 ? `${parts[0]?.[0] ?? ''}${parts[1]?.[0] ?? ''}` : local.replace(/[^a-z0-9]/gi, '').slice(0, 2)
  return (letters || '?').toUpperCase()
}
