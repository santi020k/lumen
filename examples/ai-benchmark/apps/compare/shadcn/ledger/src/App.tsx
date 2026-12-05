import { useRef, useState } from 'react'
import { PlusIcon } from 'lucide-react'

import { AppHeader } from '@/components/app-header'
import { InvoiceFormDialog, type InvoiceInput } from '@/components/invoice-form-dialog'
import { InvoicesTable } from '@/components/invoices-table'
import { SummaryTiles } from '@/components/summary-tiles'
import { Button } from '@/components/ui/button'
import { Toaster, toast } from '@/components/ui/toast'
import { clients, type Invoice, invoices as seedInvoices } from '@/data'
import { useTheme } from '@/hooks/use-theme'
import { todayIso } from '@/lib/format'
import { clientById, nextInvoiceNumber } from '@/lib/invoices'

function createId(): string {
  return typeof crypto !== 'undefined' && 'randomUUID' in crypto
    ? crypto.randomUUID()
    : `i-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`
}

export function App() {
  const { resolved, setPreference } = useTheme()
  const [invoices, setInvoices] = useState<Invoice[]>(() => seedInvoices.map((invoice) => ({ ...invoice })))
  const [formOpen, setFormOpen] = useState(false)
  const [formKey, setFormKey] = useState(0)

  const newButtonRef = useRef<HTMLButtonElement>(null)
  const returnFocusRef = useRef<HTMLElement | null>(null)

  // The trigger (e.g. the empty-state button) may be gone after saving, so fall back to "New invoice".
  function resolveReturnFocus(): HTMLElement | null {
    const element = returnFocusRef.current

    return element?.isConnected ? element : newButtonRef.current
  }

  function openCreate(trigger: HTMLElement) {
    returnFocusRef.current = trigger
    setFormKey((key) => key + 1)
    setFormOpen(true)
  }

  function createInvoice(input: InvoiceInput) {
    const invoice: Invoice = {
      id: createId(),
      number: nextInvoiceNumber(invoices),
      issuedOn: todayIso(),
      ...input
    }
    const clientName = clientById(clients, input.clientId)?.name

    setInvoices((current) => [...current, invoice])
    setFormOpen(false)
    toast.add({
      title: 'Invoice created',
      description: clientName ? `${invoice.number} for ${clientName} was added.` : `${invoice.number} was added.`,
      type: 'success'
    })
  }

  return (
    <Toaster>
      <div className="app-shell">
        <Button
          nativeButton={false}
          render={<a href="#main-content" />}
          className="fixed top-2 left-2 z-50 -translate-y-16 focus-visible:translate-y-0"
          onClick={(event) => {
            event.preventDefault()
            document.getElementById('main-content')?.focus()
          }}
        >
          Skip to content
        </Button>
        <AppHeader theme={resolved} onToggleTheme={() => setPreference(resolved === 'dark' ? 'light' : 'dark')} />
        <main id="main-content" tabIndex={-1} className="app-container flex-1 outline-none">
          <div className="page">
            <div className="page-header">
              <div className="flex flex-col gap-1">
                <h1 className="font-heading text-2xl font-semibold tracking-tight">Invoices</h1>
                <p className="text-sm text-muted-foreground">Track what you’ve billed, what’s due and what’s been paid.</p>
              </div>
              <Button ref={newButtonRef} onClick={(event) => openCreate(event.currentTarget)}>
                <PlusIcon data-icon="inline-start" aria-hidden="true" />
                New invoice
              </Button>
            </div>

            <SummaryTiles invoices={invoices} />

            <InvoicesTable invoices={invoices} clients={clients} onNewInvoice={openCreate} />
          </div>
        </main>

        <InvoiceFormDialog
          open={formOpen}
          onOpenChange={setFormOpen}
          clients={clients}
          onSubmit={createInvoice}
          finalFocus={resolveReturnFocus}
          formKey={formKey}
        />
      </div>
    </Toaster>
  )
}
