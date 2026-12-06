import { useMemo, useRef, useState } from 'react'
import { Badge, Button, Empty, FormattedDate, Label, SearchField, Select, Table, useToast } from '@santi020k/lumen-react'
import { Icon, Plus } from '@santi020k/lumen-react/icons'
import { clients, type Invoice, type InvoiceStatus } from './data'
import { InvoiceDialog, type InvoiceInput } from './InvoiceDialog'
import { formatDate, formatMoney, isStatus, statusLabels, statusOptions, statusTones } from './util'

interface Props {
  invoices: Invoice[]
  setInvoices: (updater: (prev: Invoice[]) => Invoice[]) => void
}

const filterOptions = [{ value: 'all', label: 'All statuses' }, ...statusOptions]
const clientName = (id: string): string => clients.find(c => c.id === id)?.name ?? 'Unknown client'

export function Invoices({ invoices, setInvoices }: Props) {
  const toast = useToast()
  const [query, setQuery] = useState('')
  const [status, setStatus] = useState<InvoiceStatus | 'all'>('all')
  const [formOpen, setFormOpen] = useState(false)
  const newButton = useRef<HTMLButtonElement>(null)

  const restoreFocus = () => {
    window.setTimeout(() => newButton.current?.focus(), 50)
  }

  const visible = useMemo(() => {
    const q = query.trim().toLowerCase()

    return invoices
      .filter(
        i =>
          (status === 'all' || i.status === status) &&
          (!q || `${i.number} ${clientName(i.clientId)}`.toLowerCase().includes(q))
      )
      .sort((a, b) => a.dueDate.localeCompare(b.dueDate))
  }, [invoices, query, status])

  const clearFilters = () => {
    setQuery('')
    setStatus('all')
  }

  const save = (input: InvoiceInput) => {
    setInvoices(prev => {
      const max = prev.reduce((m, i) => Math.max(m, Number(i.number.replace(/\D/g, '')) || 0), 1000)

      return [
        ...prev,
        {
          ...input,
          id: `i${Date.now()}`,
          number: `INV-${max + 1}`,
          issuedOn: new Date().toISOString().slice(0, 10)
        }
      ]
    })
    toast.create({ title: 'Invoice created', variant: 'success' })
    setFormOpen(false)
    restoreFocus()
  }

  return (
    <>
      <div className="page-head">
        <h2 className="page-title">Invoices</h2>
        <Button ref={newButton} onClick={() => setFormOpen(true)}>
          <Icon icon={Plus} /> New invoice
        </Button>
      </div>

      <div className="toolbar" role="search">
        <div className="toolbar-field">
          <Label htmlFor="invoice-search">Search invoices</Label>
          <SearchField
            id="invoice-search"
            placeholder="Search by number or client"
            value={query}
            onChange={e => setQuery(e.currentTarget.value)}
          />
        </div>
        <div className="toolbar-field">
          <Label htmlFor="invoice-status">Status</Label>
          <Select
            id="invoice-status"
            value={status}
            options={filterOptions}
            onChange={e => {
              const v = e.currentTarget.value

              if (v === 'all' || isStatus(v)) setStatus(v)
            }}
          />
        </div>
      </div>

      {visible.length === 0 ? (
        <Empty>
          <h3>No invoices match</h3>
          <p>Try a different search term or status filter.</p>
          <Button variant="outline" onClick={clearFilters}>Clear filters</Button>
        </Empty>
      ) : (
        <Table layout="records">
          <table>
            <caption className="muted">
              {visible.length} {visible.length === 1 ? 'invoice' : 'invoices'}, sorted by due date
            </caption>
            <thead>
              <tr>
                <th scope="col">Number</th>
                <th scope="col">Client</th>
                <th scope="col">Amount</th>
                <th scope="col" aria-sort="ascending">Due date</th>
                <th scope="col">Status</th>
              </tr>
            </thead>
            <tbody>
              {visible.map(i => (
                <tr key={i.id}>
                  <th scope="row">{i.number}</th>
                  <td>{clientName(i.clientId)}</td>
                  <td>{formatMoney(i.amount)}</td>
                  <td><FormattedDate dateTime={i.dueDate}>{formatDate(i.dueDate)}</FormattedDate></td>
                  <td><Badge variant={statusTones[i.status]}>{statusLabels[i.status]}</Badge></td>
                </tr>
              ))}
            </tbody>
          </table>
        </Table>
      )}

      <InvoiceDialog
        open={formOpen}
        onOpenChange={o => {
          setFormOpen(o)
          if (!o) restoreFocus()
        }}
        onSave={save}
      />
    </>
  )
}
