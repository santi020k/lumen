import { useState } from 'react'
import { clients, invoices as seedInvoices, type Invoice } from '@/data'
import { buttonVariants } from '@/components/ui/button'
import { Toaster } from '@/components/ui/sonner'
import { AppHeader } from '@/components/app-header'
import type { InvoiceFormValues } from '@/components/invoice-form-dialog'
import { InvoicesSection } from '@/components/invoices-section'
import { SummaryTiles } from '@/components/summary-tiles'
import { ThemeProvider, useTheme } from '@/components/theme'
import { todayIso } from '@/lib/format'
import { nextInvoiceNumber } from '@/lib/invoice-meta'
import { cn } from '@/lib/utils'

function createId(): string {
  return typeof crypto.randomUUID === 'function'
    ? crypto.randomUUID()
    : `i-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`
}

function Shell() {
  const { resolvedTheme } = useTheme()
  const [invoices, setInvoices] = useState<Invoice[]>(() => seedInvoices.map((invoice) => ({ ...invoice })))

  const createInvoice = (values: InvoiceFormValues) => {
    setInvoices((prev) => [
      ...prev,
      { id: createId(), number: nextInvoiceNumber(prev), issuedOn: todayIso(), ...values }
    ])
  }

  return (
    <div className="app-shell">
      <a
        href="#main"
        onClick={(event) => {
          event.preventDefault()
          document.getElementById('main')?.focus()
        }}
        className={cn(
          buttonVariants({ variant: 'default' }),
          'sr-only focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-50'
        )}
      >
        Skip to main content
      </a>
      <AppHeader />
      <main id="main" tabIndex={-1} className="app-main app-container outline-none">
        <div className="page-stack">
          <div className="flex flex-col gap-1">
            <h1 className="text-2xl font-semibold tracking-tight">Invoices</h1>
            <p className="text-muted-foreground">Track what you’ve billed, what’s outstanding and what’s been paid.</p>
          </div>
          <SummaryTiles invoices={invoices} />
          <InvoicesSection invoices={invoices} clients={clients} onCreate={createInvoice} />
        </div>
      </main>
      <Toaster theme={resolvedTheme} position="bottom-right" closeButton />
    </div>
  )
}

export function App() {
  return (
    <ThemeProvider>
      <Shell />
    </ThemeProvider>
  )
}
