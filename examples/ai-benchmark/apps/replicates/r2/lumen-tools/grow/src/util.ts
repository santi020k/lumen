import type { ProjectStatus } from './data'

export type BadgeTone = 'default' | 'secondary' | 'destructive' | 'success'

export const statusLabels: Record<ProjectStatus, string> = {
  planning: 'Planning',
  active: 'Active',
  'at-risk': 'At risk',
  done: 'Done'
}

export const statusTones: Record<ProjectStatus, BadgeTone> = {
  planning: 'secondary',
  active: 'default',
  'at-risk': 'destructive',
  done: 'success'
}

export const statusOptions = (Object.keys(statusLabels) as ProjectStatus[]).map(value => ({
  value,
  label: statusLabels[value]
}))

export const isStatus = (value: string): value is ProjectStatus => value in statusLabels

const currency = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', maximumFractionDigits: 0 })

export const formatMoney = (n: number): string => currency.format(n)

export const formatDate = (iso: string): string =>
  new Date(`${iso}T00:00:00`).toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: 'numeric' })

const rtf = new Intl.RelativeTimeFormat('en', { numeric: 'auto' })

export const relativeTime = (iso: string, now: number = Date.now()): string => {
  const minutes = Math.round((new Date(iso).getTime() - now) / 60000)
  const abs = Math.abs(minutes)

  if (abs < 60) return rtf.format(minutes, 'minute')
  if (abs < 60 * 24) return rtf.format(Math.round(minutes / 60), 'hour')

  return rtf.format(Math.round(minutes / 1440), 'day')
}
