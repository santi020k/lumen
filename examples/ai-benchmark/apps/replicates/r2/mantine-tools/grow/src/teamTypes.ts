import type { Member } from './data'

export type AccessLevel = 'Admin' | 'Editor' | 'Viewer'

export interface TeamMember extends Member {
  access: AccessLevel
  pending: boolean
  email?: string
}

export const ACCESS_LEVELS: AccessLevel[] = ['Admin', 'Editor', 'Viewer']

export function isAccessLevel(value: string | null): value is AccessLevel {
  return ACCESS_LEVELS.some(level => level === value)
}

export const PENDING_ROLE = 'Not set yet'
