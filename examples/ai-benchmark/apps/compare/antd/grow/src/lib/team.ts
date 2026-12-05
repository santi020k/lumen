import type { Member } from '../data'

export type AccessLevel = 'admin' | 'editor' | 'viewer'
export type MemberStatus = 'active' | 'pending'

/** A seed member plus the workspace details the Team page manages. */
export interface TeamMember extends Member {
  email: string
  access: AccessLevel
  status: MemberStatus
}

export const ACCESS_META: Record<AccessLevel, { label: string; description: string }> = {
  admin: { label: 'Admin', description: 'Manage members, projects and settings.' },
  editor: { label: 'Editor', description: 'Create and edit projects.' },
  viewer: { label: 'Viewer', description: 'View projects without making changes.' }
}

const ACCESS_LEVELS: readonly AccessLevel[] = ['admin', 'editor', 'viewer']

export const ACCESS_OPTIONS: { value: AccessLevel; label: string }[] = ACCESS_LEVELS.map((value) => ({
  value,
  label: ACCESS_META[value].label
}))

export const ACCESS_HELP = 'Admins manage members and settings, editors create and edit projects, viewers can only look.'

const emailFromName = (name: string): string =>
  `${name
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .trim()
    .replace(/\s+/g, '.')}@fieldnote.app`

/** Seed members are active; the first (the workspace owner) is an admin, everyone else an editor. */
export const buildTeam = (members: Member[]): TeamMember[] =>
  members.map((member, index) => ({
    ...member,
    email: emailFromName(member.name),
    access: index === 0 ? 'admin' : 'editor',
    status: 'active'
  }))

const createId = (): string => `m-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`

/** An invited person: shown by email until they accept, with no job role yet. */
export const createPendingMember = (email: string, access: AccessLevel): TeamMember => {
  const letters = email.split('@')[0]?.replace(/[^a-z]/gi, '') ?? ''
  return {
    id: createId(),
    name: email,
    role: '',
    initials: (letters.slice(0, 2) || '?').toUpperCase(),
    email,
    access,
    status: 'pending'
  }
}
