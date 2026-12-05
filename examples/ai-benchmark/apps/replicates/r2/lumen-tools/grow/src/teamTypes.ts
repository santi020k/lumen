import type { Member } from './data'

export type Access = 'admin' | 'editor' | 'viewer'

export interface TeamMember extends Member {
  access: Access
  pending: boolean
  email?: string
}

export const accessLabels: Record<Access, string> = {
  admin: 'Admin',
  editor: 'Editor',
  viewer: 'Viewer'
}

export const accessOptions = (Object.keys(accessLabels) as Access[]).map(value => ({
  value,
  label: accessLabels[value]
}))

export const isAccess = (value: string): value is Access => value in accessLabels

const seedAccess: Record<string, Access> = {
  m1: 'admin',
  m2: 'editor',
  m3: 'editor',
  m4: 'editor',
  m5: 'viewer',
  m6: 'viewer'
}

export const toTeamMember = (m: Member): TeamMember => ({
  ...m,
  access: seedAccess[m.id] ?? 'viewer',
  pending: false
})
