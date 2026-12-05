import { useCallback, useEffect, useRef, useState } from 'react'
import { AppHeader } from './components/AppHeader'
import { ToastProvider } from './components/Toast'
import { clients, invoices as seedInvoices, type Invoice } from './data'
import { useMediaQuery } from './hooks/useMediaQuery'
import { toISODate } from './lib/format'
import { Invoices } from './pages/Invoices'
import type { InvoiceInput, ThemePreference } from './types'
import './styles/global.css'

function createInvoiceId(): string {
  return `i-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`
}

function nextInvoiceNumber(existing: Invoice[]): string {
  const highest = existing.reduce((max, invoice) => {
    const value = Number(invoice.number.replace(/\D/g, ''))
    return Number.isFinite(value) ? Math.max(max, value) : max
  }, 1000)
  return `INV-${highest + 1}`
}

export function App() {
  const mainRef = useRef<HTMLElement>(null)
  const [invoices, setInvoices] = useState<Invoice[]>(() => seedInvoices.map((invoice) => ({ ...invoice })))
  const [themePreference, setThemePreference] = useState<ThemePreference>('system')

  const prefersDark = useMediaQuery('(prefers-color-scheme: dark)')
  const resolvedTheme = themePreference === 'system' ? (prefersDark ? 'dark' : 'light') : themePreference

  useEffect(() => {
    const root = document.documentElement
    root.dataset.theme = resolvedTheme
    root.style.colorScheme = resolvedTheme
  }, [resolvedTheme])

  useEffect(() => {
    document.title = 'Invoices · Ledger'
  }, [])

  const createInvoice = useCallback((input: InvoiceInput) => {
    setInvoices((current) => [
      ...current,
      {
        ...input,
        id: createInvoiceId(),
        number: nextInvoiceNumber(current),
        issuedOn: toISODate(new Date())
      }
    ])
  }, [])

  return (
    <ToastProvider>
      <a
        className="skip-link"
        href="#main"
        onClick={(event) => {
          event.preventDefault()
          mainRef.current?.focus()
        }}
      >
        Skip to main content
      </a>
      <AppHeader
        theme={resolvedTheme}
        onToggleTheme={() => setThemePreference(resolvedTheme === 'dark' ? 'light' : 'dark')}
      />
      <main id="main" ref={mainRef} className="app-main" tabIndex={-1}>
        <Invoices invoices={invoices} clients={clients} onCreate={createInvoice} />
      </main>
    </ToastProvider>
  )
}
