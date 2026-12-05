// Seed data provided by the host. Treat it as read-only input; copy it into state to edit.
export type ProjectStatus = 'planning' | 'active' | 'at-risk' | 'done'

export interface Member {
  id: string
  name: string
  role: string
  initials: string
}

export interface Project {
  id: string
  name: string
  ownerId: string
  status: ProjectStatus
  dueDate: string
  progress: number
  budget: number
  spent: number
  description: string
}

export interface Activity {
  id: string
  memberId: string
  message: string
  at: string
}

export const members: Member[] = [
  { id: 'm1', name: 'Ana Ríos', role: 'Product lead', initials: 'AR' },
  { id: 'm2', name: 'Kofi Mensah', role: 'Engineer', initials: 'KM' },
  { id: 'm3', name: 'Lena Fischer', role: 'Designer', initials: 'LF' },
  { id: 'm4', name: 'Tomás Herrera', role: 'Engineer', initials: 'TH' },
  { id: 'm5', name: 'Priya Nair', role: 'Data analyst', initials: 'PN' },
  { id: 'm6', name: 'Sam Okafor', role: 'QA', initials: 'SO' }
]

export const projects: Project[] = [
  { id: 'p1', name: 'Checkout redesign', ownerId: 'm3', status: 'active', dueDate: '2027-01-15', progress: 62, budget: 40000, spent: 23100, description: 'Simplify the three-step checkout into one page.' },
  { id: 'p2', name: 'Mobile onboarding', ownerId: 'm1', status: 'at-risk', dueDate: '2026-12-20', progress: 35, budget: 25000, spent: 27400, description: 'New first-run flow for iOS and Android.' },
  { id: 'p3', name: 'Billing API v2', ownerId: 'm2', status: 'active', dueDate: '2027-02-01', progress: 48, budget: 60000, spent: 30500, description: 'Usage-based billing endpoints and webhooks.' },
  { id: 'p4', name: 'Analytics warehouse', ownerId: 'm5', status: 'planning', dueDate: '2027-03-10', progress: 10, budget: 80000, spent: 4200, description: 'Move event data into a columnar warehouse.' },
  { id: 'p5', name: 'Accessibility audit', ownerId: 'm6', status: 'done', dueDate: '2026-11-28', progress: 100, budget: 12000, spent: 11800, description: 'WCAG 2.2 AA audit of the web app.' },
  { id: 'p6', name: 'Search relevance', ownerId: 'm4', status: 'active', dueDate: '2027-01-30', progress: 71, budget: 30000, spent: 19900, description: 'Tune ranking and add typo tolerance.' },
  { id: 'p7', name: 'Design tokens', ownerId: 'm3', status: 'done', dueDate: '2026-11-15', progress: 100, budget: 15000, spent: 14100, description: 'Shared color, type and spacing tokens.' },
  { id: 'p8', name: 'Support inbox', ownerId: 'm1', status: 'at-risk', dueDate: '2026-12-12', progress: 20, budget: 18000, spent: 19250, description: 'Unified inbox for email and chat support.' }
]

export const activity: Activity[] = [
  { id: 'a1', memberId: 'm3', message: 'moved Checkout redesign to review', at: '2026-12-04T09:12:00Z' },
  { id: 'a2', memberId: 'm2', message: 'merged the webhook retry change', at: '2026-12-04T08:40:00Z' },
  { id: 'a3', memberId: 'm6', message: 'closed 14 accessibility issues', at: '2026-12-03T17:05:00Z' },
  { id: 'a4', memberId: 'm1', message: 'flagged Support inbox as at risk', at: '2026-12-03T15:22:00Z' },
  { id: 'a5', memberId: 'm5', message: 'shared the warehouse cost estimate', at: '2026-12-03T11:48:00Z' },
  { id: 'a6', memberId: 'm4', message: 'shipped typo tolerance to staging', at: '2026-12-02T16:30:00Z' }
]
