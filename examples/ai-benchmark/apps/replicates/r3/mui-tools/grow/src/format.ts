import { members, type Member, type ProjectStatus } from './data'

export const statusMeta: Record<
  ProjectStatus,
  { label: string; color: 'default' | 'primary' | 'error' | 'success' }
> = {
  planning: { label: 'Planning', color: 'default' },
  active: { label: 'Active', color: 'primary' },
  'at-risk': { label: 'At risk', color: 'error' },
  done: { label: 'Done', color: 'success' }
}

export const statusOrder: ProjectStatus[] = ['planning', 'active', 'at-risk', 'done']

export function isStatus(value: string): value is ProjectStatus {
  return value === 'planning' || value === 'active' || value === 'at-risk' || value === 'done'
}

export function getMember(id: string): Member | undefined {
  return members.find(member => member.id === id)
}

export function ownerName(id: string): string {
  return getMember(id)?.name ?? 'Unassigned'
}

const currency = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', maximumFractionDigits: 0 })
const compactCurrency = new Intl.NumberFormat('en-US', {
  style: 'currency',
  currency: 'USD',
  notation: 'compact',
  maximumFractionDigits: 1
})

export const formatCurrency = (value: number): string => currency.format(value)
export const formatCompactCurrency = (value: number): string => compactCurrency.format(value)

export function formatDate(iso: string): string {
  const [year, month, day] = iso.split('-').map(Number)

  if (year === undefined || month === undefined || day === undefined) return iso

  return new Date(year, month - 1, day).toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric'
  })
}

const relative = new Intl.RelativeTimeFormat('en', { numeric: 'auto' })

export function relativeTime(iso: string, now: number): string {
  const seconds = Math.round((new Date(iso).getTime() - now) / 1000)
  const abs = Math.abs(seconds)

  if (abs < 60) return relative.format(seconds, 'second')
  if (abs < 3600) return relative.format(Math.round(seconds / 60), 'minute')
  if (abs < 86400) return relative.format(Math.round(seconds / 3600), 'hour')

  return relative.format(Math.round(seconds / 86400), 'day')
}

export const visuallyHidden = {
  position: 'absolute',
  width: 1,
  height: 1,
  overflow: 'hidden',
  clip: 'rect(0 0 0 0)',
  whiteSpace: 'nowrap'
} as const
