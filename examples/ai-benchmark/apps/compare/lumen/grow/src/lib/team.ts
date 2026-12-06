import type { Member } from '../data'

export type AccessLevel = 'admin' | 'editor' | 'viewer'
export type MemberStatus = 'active' | 'pending'

export interface TeamMember {
  id: string
  name: string
  /** Job role; pending invitees have none until they join. */
  role: string | null
  initials: string
  email: string
  access: AccessLevel
  status: MemberStatus
}

export const accessOptions: { label: string; value: AccessLevel; description: string }[] = [
  { description: 'Manage members, access and every project.', label: 'Admin', value: 'admin' },
  { description: 'Create, edit and delete projects.', label: 'Editor', value: 'editor' },
  { description: 'View projects and reports without editing.', label: 'Viewer', value: 'viewer' }
]

export const accessLabel = (access: AccessLevel): string =>
  accessOptions.find(option => option.value === access)?.label ?? access

export const isAccessLevel = (value: string): value is AccessLevel =>
  accessOptions.some(option => option.value === value)

export const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

const seedAccess: Record<string, AccessLevel> = { m1: 'admin', m5: 'viewer' }

const emailFor = (name: string): string =>
  `${name
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLocaleLowerCase()
    .replace(/\s+/g, '.')}@fieldnote.app`

export const toTeamMembers = (members: Member[]): TeamMember[] =>
  members.map(member => ({
    access: seedAccess[member.id] ?? 'editor',
    email: emailFor(member.name),
    id: member.id,
    initials: member.initials,
    name: member.name,
    role: member.role,
    status: 'active'
  }))

export const initialsFromEmail = (email: string): string => {
  const parts = (email.split('@')[0] ?? '').split(/[._-]+/).filter(Boolean)
  const letters = parts.length > 1 ? `${parts[0]?.[0] ?? ''}${parts[1]?.[0] ?? ''}` : (parts[0] ?? '').slice(0, 2)

  return letters.toLocaleUpperCase() || '?'
}
