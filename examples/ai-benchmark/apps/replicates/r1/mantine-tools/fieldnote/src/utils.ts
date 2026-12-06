import type { ProjectStatus } from './data'

export const statusMeta: Record<ProjectStatus, { label: string; color: string }> = {
  planning: { label: 'Planning', color: '#495057' },
  active: { label: 'Active', color: '#1864ab' },
  'at-risk': { label: 'At risk', color: '#a61e1e' },
  done: { label: 'Done', color: '#1e6b32' }
}

export const statusOptions = (Object.keys(statusMeta) as ProjectStatus[]).map((value) => ({
  value,
  label: statusMeta[value].label
}))

export function isStatus(value: string | null): value is ProjectStatus {
  return value === 'planning' || value === 'active' || value === 'at-risk' || value === 'done'
}

const currency = new Intl.NumberFormat('en-US', {
  style: 'currency',
  currency: 'USD',
  maximumFractionDigits: 0
})
const compact = new Intl.NumberFormat('en-US', {
  style: 'currency',
  currency: 'USD',
  notation: 'compact',
  maximumFractionDigits: 1
})

export const formatMoney = (n: number): string => currency.format(n)
export const formatCompact = (n: number): string => compact.format(n)

export function formatDate(iso: string): string {
  return new Date(`${iso}T00:00:00`).toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric'
  })
}

const rtf = new Intl.RelativeTimeFormat('en', { numeric: 'auto' })

export function relativeTime(iso: string, now: number = Date.now()): string {
  const seconds = Math.round((new Date(iso).getTime() - now) / 1000)
  const abs = Math.abs(seconds)
  if (abs < 60) return rtf.format(seconds, 'second')
  if (abs < 3600) return rtf.format(Math.round(seconds / 60), 'minute')
  if (abs < 86400) return rtf.format(Math.round(seconds / 3600), 'hour')
  return rtf.format(Math.round(seconds / 86400), 'day')
}
