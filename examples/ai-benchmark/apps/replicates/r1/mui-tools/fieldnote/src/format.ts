import type { ProjectStatus } from './data'

export const statusLabels: Record<ProjectStatus, string> = {
  planning: 'Planning',
  active: 'Active',
  'at-risk': 'At risk',
  done: 'Done'
}

export const statusOrder: ProjectStatus[] = ['planning', 'active', 'at-risk', 'done']

export type StatusColor = 'default' | 'primary' | 'error' | 'success'

export const statusColors: Record<ProjectStatus, StatusColor> = {
  planning: 'default',
  active: 'primary',
  'at-risk': 'error',
  done: 'success'
}

export const progressColors: Record<ProjectStatus, 'primary' | 'error' | 'success'> = {
  planning: 'primary',
  active: 'primary',
  'at-risk': 'error',
  done: 'success'
}

const currency =new Intl.NumberFormat('en-US', {
  style: 'currency',
  currency: 'USD',
  maximumFractionDigits: 0
})

export function formatMoney(value: number): string {
  return currency.format(value)
}

export function formatDate(iso: string): string {
  const [y, m, d] = iso.split('-').map(Number)
  if (!y || !m || !d) return iso
  return new Date(y, m - 1, d).toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric'
  })
}

const rtf = new Intl.RelativeTimeFormat('en', { numeric: 'auto' })

export function relativeTime(iso: string, now: number = Date.now()): string {
  const diffSec = Math.round((new Date(iso).getTime() - now) / 1000)
  const abs = Math.abs(diffSec)
  if (abs < 60) return rtf.format(diffSec, 'second')
  if (abs < 3600) return rtf.format(Math.round(diffSec / 60), 'minute')
  if (abs < 86400) return rtf.format(Math.round(diffSec / 3600), 'hour')
  if (abs < 86400 * 30) return rtf.format(Math.round(diffSec / 86400), 'day')
  return rtf.format(Math.round(diffSec / (86400 * 30)), 'month')
}
