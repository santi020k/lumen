import { useCallback, useSyncExternalStore } from 'react'
import type { Client, InvoiceStatus } from './data'

export type ThemeMode = 'light' | 'dark' | 'system'

export const STATUS_LABEL: Record<InvoiceStatus, string> = {
  draft: 'Draft',
  sent: 'Sent',
  paid: 'Paid',
  overdue: 'Overdue'
}

export const STATUS_BADGE: Record<InvoiceStatus, 'default' | 'processing' | 'success' | 'error'> = {
  draft: 'default',
  sent: 'processing',
  paid: 'success',
  overdue: 'error'
}

const currency = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', maximumFractionDigits: 0 })
export const formatMoney = (value: number): string => currency.format(value)

const dateFormat = new Intl.DateTimeFormat('en-US', { year: 'numeric', month: 'short', day: 'numeric', timeZone: 'UTC' })
export const formatDate = (iso: string): string => dateFormat.format(new Date(`${iso}T00:00:00Z`))

export const clientName = (list: Client[], id: string): string => list.find((c) => c.id === id)?.name ?? 'Unknown'

export function useMediaQuery(query: string): boolean {
  const subscribe = useCallback(
    (onChange: () => void) => {
      const media = window.matchMedia(query)
      media.addEventListener('change', onChange)
      return () => media.removeEventListener('change', onChange)
    },
    [query]
  )
  return useSyncExternalStore(subscribe, () => window.matchMedia(query).matches)
}
