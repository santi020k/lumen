import { useRef, useState, type Dispatch, type SetStateAction } from 'react'
import { Badge, Button, Empty, Label, SearchField, Select, Stat, Table, useToast } from '@santi020k/lumen-react'
import { Icon, Plus } from '@santi020k/lumen-react/icons'
import { clients, type Invoice, type InvoiceStatus } from '../data'
import { formatDate, formatMoney, isStatus, statusLabels, statusOptions, statusVariants } from '../lib'
import { InvoiceDialog, type InvoiceInput } from './InvoiceDialog'

type StatusFilter = 'all' | InvoiceStatus

const filterOptions = [{ value: 'all', label: 'All statuses' }, ...statusOptions]

const clientName = (id: string) => clients.find(c => c.id === id)?.name ?? 'Unknown client'

const sum = (list: Invoice[], statuses: InvoiceStatus[]) =>
  list.filter(i => statuses.includes(i.status)).reduce((s, i) => s + i.amount, 0)

interface Props {
  invoices: Invoice[]
  setInvoices: Dispatch<SetStateAction<Invoice[]>>
}

export function Invoices({ invoices, setInvoices }: Props) {
  const toast = useToast()
  const [query, setQuery] = useState('')
  const [status, setStatus] = useState<StatusFilter>('all')
  const [dialogOpen, setDialogOpen] = useState(false)
  const newButtonRef = useRef<HTMLButtonElement>(null)

  const q = query.trim().toLowerCase()
  const visible = invoices
    .filter(i => status === 'all' || i.status === status)
    .filter(i => !q || i.number.toLowerCase().includes(q) || clientName(i.clientId).toLowerCase().includes(q))
    .sort((a, b) => a.dueDate.localeCompare(b.dueDate))

  const clearFilters = () => {
    setQuery('')
    setStatus('all')
  }

  const onDialogChange = (open: boolean) => {
    setDialogOpen(open)
    if (!open) window.setTimeout(() => newButtonRef.current?.focus(), 0)
  }

  const save = (v: InvoiceInput) => {
    const last = invoices.reduce((m, i) => Math.max(m, Number(i.number.replace(/\D/g, '')) || 0), 1000)
    setInvoices(list => [
      ...list,
      {
        id: crypto.randomUUID(),
        number: `INV-${last + 1}`,
        issuedOn: new Date().toISOString().slice(0, 10),
        ...v
      }
    ])
    toast.create({ title: 'Invoice created', variant: 'success' })
    onDialogChange(false)
  }

  return (
    <>
      <h1>Invoices</h1>

      <section aria-label="Key figures" className="stat-grid">
        <Stat label="Outstanding" value={formatMoney(sum(invoices, ['sent', 'overdue']))} />
        <Stat label="Overdue" value={formatMoney(sum(invoices, ['overdue']))} tone="danger" />
        <Stat label="Paid" value={formatMoney(sum(invoices, ['paid']))} tone="success" />
      </section>

      <div className="toolbar" role="search" aria-label="Filter invoices">
        <div className="filter-field grow">
          <Label htmlFor="invoice-search">Search invoices</Label>
          <SearchField
            id="invoice-search"
            placeholder="Search by number or client"
            value={query}
            onChange={e => setQuery(e.target.value)}
          />
        </div>
        <div className="filter-field fixed">
          <Label htmlFor="invoice-status-filter">Status</Label>
          <Select
            id="invoice-status-filter"
            options={filterOptions}
            value={status}
            onValueChange={v => setStatus(isStatus(v) ? v : 'all')}
          />
        </div>
        <Button ref={newButtonRef} className="toolbar-end" onClick={() => setDialogOpen(true)}>
          <Icon icon={Plus} /> New invoice
        </Button>
      </div>

      {visible.length === 0 ? (
        <Empty>
          <h2>No invoices match</h2>
          <p>Try a different search or status, or clear the filters.</p>
          <Button variant="outline" onClick={clearFilters}>Clear filters</Button>
        </Empty>
      ) : (
        <Table layout="records">
          <table>
            <caption className="muted">
              Showing {visible.length} of {invoices.length} invoices
            </caption>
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
                  <td className="num">{formatMoney(i.amount)}</td>
                  <td><time dateTime={i.dueDate}>{formatDate(i.dueDate)}</time></td>
                  <td><Badge variant={statusVariants[i.status]}>{statusLabels[i.status]}</Badge></td>
                </tr>
              ))}
            </tbody>
          </table>
        </Table>
      )}

      <InvoiceDialog open={dialogOpen} onOpenChange={onDialogChange} onSubmit={save} />
    </>
  )
}
