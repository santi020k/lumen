import { useEffect, useState } from 'react'
import { MoonIcon, ReceiptTextIcon, SunIcon } from 'lucide-react'

import { clients, invoices as seedInvoices, type Invoice } from '@/data'
import { Invoices } from '@/components/invoices'
import type { InvoiceInput } from '@/components/invoice-dialog'
import { Button } from '@/components/ui/button'
import { Toaster, toast } from '@/components/ui/toast'

type Theme = 'light' | 'dark'

export function App() {
  const [invoices, setInvoices] = useState<Invoice[]>(() => seedInvoices.map(i => ({ ...i })))
  const [theme, setTheme] = useState<Theme>(() =>
    window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light'
  )
  const dark = theme === 'dark'

  useEffect(() => {
    document.documentElement.classList.toggle('dark', dark)
  }, [dark])

  useEffect(() => {
    document.title = 'Invoices · Ledger'
  }, [])

  function create(input: InvoiceInput) {
    setInvoices(prev => {
      const max = prev.reduce((m, i) => Math.max(m, Number(i.number.replace(/\D/g, '')) || 0), 1000)
      const today = new Date().toISOString().slice(0, 10)
      return [...prev, { ...input, id: `i${Date.now()}`, number: `INV-${max + 1}`, issuedOn: today }]
    })
    toast.add({ title: 'Invoice created', type: 'success' })
  }

  return (
    <Toaster>
      <div className="flex min-h-svh flex-col">
        <header className="sticky top-0 z-40 border-b bg-background">
          <div className="mx-auto flex h-14 w-full max-w-6xl items-center gap-2 px-4">
            <a
              href="#/"
              className="flex items-center gap-2 rounded-lg px-1 text-base font-semibold outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              <ReceiptTextIcon aria-hidden="true" className="size-5" />
              Ledger
            </a>
            <Button
              variant="outline"
              size="icon"
              className="ml-auto"
              aria-label={dark ? 'Switch to light theme' : 'Switch to dark theme'}
              onClick={() => setTheme(dark ? 'light' : 'dark')}
            >
              {dark ? <SunIcon /> : <MoonIcon />}
            </Button>
          </div>
        </header>
        <main className="page flex-1">
          <Invoices invoices={invoices} clients={clients} onCreate={create} />
        </main>
      </div>
    </Toaster>
  )
}
