import { useEffect, useState } from 'react'
import { invoices as seedInvoices, type Invoice } from '@/data'
import { AppHeader } from '@/components/app-header'
import { Invoices } from '@/components/invoices'
import { Summary } from '@/components/summary'
import { toast, Toaster } from '@/components/ui/toast'

export function App() {
  const [invoices, setInvoices] = useState<Invoice[]>(() => [...seedInvoices])

  useEffect(() => {
    document.title = 'Invoices · Ledger'
  }, [])

  const create = (invoice: Invoice) => {
    setInvoices((current) => [...current, invoice])
    toast.add({ title: 'Invoice created', type: 'success' })
  }

  return (
    <Toaster>
      <div className="flex min-h-svh flex-col bg-background">
        <a
          href="#main"
          className="sr-only focus:not-sr-only focus:absolute focus:left-2 focus:top-2 focus:z-50 focus:rounded-md focus:bg-primary focus:px-3 focus:py-2 focus:text-primary-foreground"
        >
          Skip to content
        </a>
        <AppHeader />
        <main id="main" tabIndex={-1} className="mx-auto flex w-full max-w-6xl flex-1 flex-col gap-6 px-4 py-8 outline-none">
          <Summary invoices={invoices} />
          <Invoices invoices={invoices} onCreate={create} />
        </main>
      </div>
    </Toaster>
  )
}
