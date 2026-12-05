import type { Member } from './data'

export type Access = 'Admin' | 'Editor' | 'Viewer'

export const accessLevels: Access[] = ['Admin', 'Editor', 'Viewer']

export function isAccess(value: string | null): value is Access {
  return value === 'Admin' || value === 'Editor' || value === 'Viewer'
}

export interface TeamMember extends Member {
  access: Access
  pending: boolean
  email?: string
}

const seedAccess: Record<string, Access> = { m1: 'Admin', m2: 'Editor', m3: 'Editor', m4: 'Editor', m5: 'Viewer', m6: 'Viewer' }

export const seedTeam = (members: Member[]): TeamMember[] =>
  members.map((m) => ({ ...m, access: seedAccess[m.id] ?? 'Viewer', pending: false }))

export const isValidEmail = (value: string): boolean => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value)

export const initialsFromEmail = (email: string): string =>
  (email.split('@')[0] ?? '').replace(/[^a-z0-9]/gi, '').slice(0, 2).toUpperCase() || '?'
