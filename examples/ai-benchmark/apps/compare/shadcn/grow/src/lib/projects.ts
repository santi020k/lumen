import type { Member, ProjectStatus } from '@/data'

export const statusLabels: Record<ProjectStatus, string> = {
  planning: 'Planning',
  active: 'Active',
  'at-risk': 'At risk',
  done: 'Done'
}

export const statusOrder: readonly ProjectStatus[] = ['planning', 'active', 'at-risk', 'done']

export function isProjectStatus(value: string): value is ProjectStatus {
  return (statusOrder as readonly string[]).includes(value)
}

export function memberById(list: readonly Member[], id: string): Member | undefined {
  return list.find((member) => member.id === id)
}
