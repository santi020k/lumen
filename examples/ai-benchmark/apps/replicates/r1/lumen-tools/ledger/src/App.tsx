import './lumen-styles'
import './app.css'
import { useEffect, useMemo, useRef, useState } from 'react'
import {
  Badge,
  Button,
  Empty,
  Label,
  SearchField,
  Select,
  Stat,
  Table,
  ThemeToggle,
  ToastProvider,
  useToast
} from '@santi020k/lumen-react'
import { Icon, Plus } from '@santi020k/lumen-react/icons'
import { clients, invoices as seedInvoices, type Invoice } from './data'
import { formatDate, formatMoney, statusLabels, statusOptions, statusVariant } from './format'
import { InvoiceDialog, type InvoiceValues } from './InvoiceDialog'

const filterOptions = [{ value: 'all', label: 'All statuses' }, ...statusOptions]
const clientName = (id: string): string => clients.find(c => c.id === id)?.name ?? 'Unknown'
const sum = (list: Invoice[]): number => list.reduce((s, i) => s + i.amount, 0)

function Shell() {
  const toast = useToast()
  const [invoices, setInvoices] = useState<Invoice[]>(seedInvoices)
  const [isDark, setIsDark] = useState(false)
  const [query, setQuery] = useState('')
  const [status, setStatus] = useState('all')
  const [dialogOpen, setDialogOpen] = useState(false)
  const [formKey, setFormKey] = useState(0)
  const newButton = useRef<HTMLButtonElement>(null)

  useEffect(() => {
    const root = document.documentElement
    root.setAttribute('data-theme', isDark ? 'dark' : 'light')
    root.classList.toggle('dark', isDark)
  }, [isDark])

  const outstanding = sum(invoices.filter(i => i.status === 'sent' || i.status === 'overdue'))
  const overdue = sum(invoices.filter(i => i.status === 'overdue'))
  const paid = sum(invoices.filter(i => i.status === 'paid'))

  const visible = useMemo(() => {
    const q = query.trim().toLowerCase()
    return invoices.filter(
      i =>
        (status === 'all' || i.status === status) &&
        (!q || i.number.toLowerCase().includes(q) || clientName(i.clientId).toLowerCase().includes(q))
    )
  }, [invoices, query, status])

  const filtered = query !== '' || status !== 'all'

  function onDialogChange(open: boolean) {
    setDialogOpen(open)
    if (!open) setTimeout(() => newButton.current?.focus(), 0)
  }

  function openNew() {
    setFormKey(k => k + 1)
    setDialogOpen(true)
  }

  function save(values: InvoiceValues) {
    const next = invoices.reduce((m, i) => Math.max(m, Number(i.number.replace(/\D/g, ''))), 1000) + 1
    const today = new Date().toISOString().slice(0, 10)
    setInvoices(prev => [...prev, { ...values, id: 'i' + Date.now(), number: 'INV-' + next, issuedOn: today }])
    toast.create({ title: 'Invoice created', variant: 'success' })
    onDialogChange(false)
  }

  function clearFilters() {
    setQuery('')
    setStatus('all')
  }

  return (
    <>
      <header className="app-header">
        <p className="brand">Ledger</p>
        <div className="header-actions">
          <ThemeToggle aria-label="Dark mode" aria-pressed={isDark} onClick={() => setIsDark(d => !d)} />
        </div>
      </header>
      <main className="page" id="main">
        <div className="page-title-row">
          <h1>Invoices</h1>
          <Button ref={newButton} onClick={openNew}>
            <Icon icon={Plus} /> New invoice
          </Button>
        </div>
        <section aria-label="Key figures" className="stat-grid">
          <Stat label="Outstanding" value={formatMoney(outstanding)} />
          <Stat label="Overdue" value={formatMoney(overdue)} />
          <Stat label="Paid" value={formatMoney(paid)} />
        </section>
        <div className="toolbar" role="search">
          <div className="toolbar-field toolbar-search">
            <Label htmlFor="inv-search">Search invoices</Label>
            <SearchField
              id="inv-search"
              value={query}
              placeholder="Search by number or client"
              onChange={e => setQuery(e.target.value)}
            />
          </div>
          <div className="toolbar-field">
            <Label htmlFor="inv-filter">Status</Label>
            <Select id="inv-filter" value={status} options={filterOptions} onChange={e => setStatus(e.target.value)} />
          </div>
        </div>
        {visible.length === 0 ? (
          <Empty>
            <h2>No invoices found</h2>
            <p>{filtered ? 'No invoice matches your search or filter.' : 'Create your first invoice to get started.'}</p>
            {filtered ? (
              <Button variant="outline" onClick={clearFilters}>
                Clear filters
              </Button>
            ) : (
              <Button onClick={openNew}>New invoice</Button>
            )}
          </Empty>
        ) : (
          <Table layout="records">
            <table>
              <caption className="sr-only">Invoices</caption>
              <thead>
                <tr>
                  <th scope="col">Number</th>
                  <th scope="col">Client</th>
                  <th scope="col">Amount</th>
                  <th scope="col">Due date</th>
                  <th scope="col">Status</th>
                </tr>
              </thead>
              <tbody>
                {visible.map(i => (
                  <tr key={i.id}>
                    <th scope="row">{i.number}</th>
                    <td>{clientName(i.clientId)}</td>
                    <td>{formatMoney(i.amount)}</td>
                    <td>
                      <time dateTime={i.dueDate}>{formatDate(i.dueDate)}</time>
                    </td>
                    <td>
                      <Badge variant={statusVariant[i.status]}>{statusLabels[i.status]}</Badge>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </Table>
        )}
        <InvoiceDialog open={dialogOpen} formKey={formKey} onOpenChange={onDialogChange} onSubmit={save} />
      </main>
    </>
  )
}

export function App() {
  return (
    <ToastProvider placement="bottom-right">
      <Shell />
    </ToastProvider>
  )
}
