import { useState } from 'react'

import { AppHeader } from '@/components/app-header'
import type { InvoiceFormValues } from '@/components/invoice-form-dialog'
import { Toaster } from '@/components/ui/toast'
import { clients, invoices as seedInvoices, type Invoice } from '@/data'
import { useTheme } from '@/hooks/use-theme'
import { todayIso } from '@/lib/format'
import { Invoices } from '@/pages/invoices'

/** Newest first, so a freshly created invoice appears at the top of the table. */
function sortNewestFirst(list: Invoice[]): Invoice[] {
  return [...list].sort((a, b) => b.number.localeCompare(a.number, 'en', { numeric: true }))
}

function nextInvoiceNumber(list: Invoice[]): string {
  const highest = list.reduce((max, invoice) => {
    const value = Number.parseInt(invoice.number.replace(/\D/g, ''), 10)
    return Number.isFinite(value) && value > max ? value : max
  }, 1000)
  return `INV-${highest + 1}`
}

let nextId = seedInvoices.length + 1

export function App() {
  const { theme, toggleTheme } = useTheme()
  const [invoices, setInvoices] = useState<Invoice[]>(() => sortNewestFirst(seedInvoices.map((i) => ({ ...i }))))

  const createInvoice = (values: InvoiceFormValues): Invoice => {
    const invoice: Invoice = {
      id: `i${nextId++}`,
      number: nextInvoiceNumber(invoices),
      issuedOn: todayIso(),
      ...values
    }
    setInvoices((prev) => sortNewestFirst([...prev, invoice]))
    return invoice
  }

  return (
    <Toaster>
      <div className="app-shell">
        <a
          href="#main-content"
          className="sr-only rounded-md bg-primary px-3 py-2 text-sm font-medium text-primary-foreground focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-50"
        >
          Skip to content
        </a>
        <AppHeader theme={theme} onToggleTheme={toggleTheme} />
        <main id="main-content" tabIndex={-1} className="app-container app-main outline-none">
          <Invoices invoices={invoices} clients={clients} onCreate={createInvoice} />
        </main>
        <footer className="app-container border-t py-4 text-xs text-muted-foreground">
          Ledger · data is kept in memory and resets on reload.
        </footer>
      </div>
    </Toaster>
  )
}
