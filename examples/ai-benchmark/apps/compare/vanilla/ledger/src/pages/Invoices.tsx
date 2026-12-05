import { useId, useMemo, useRef, useState } from 'react'
import { Icon } from '../components/Icon'
import { InvoiceTable } from '../components/InvoiceTable'
import { SummaryTiles } from '../components/SummaryTiles'
import { useToast } from '../components/Toast'
import type { Client, Invoice } from '../data'
import { isInvoiceStatus, pluralize, STATUS_LABELS, STATUS_ORDER } from '../lib/format'
import type { InvoiceInput, StatusFilter } from '../types'
import { InvoiceDialog } from './InvoiceDialog'
import './Invoices.css'

interface InvoicesProps {
  invoices: Invoice[]
  clients: Client[]
  onCreate: (input: InvoiceInput) => void
}

function isStatusFilter(value: string): value is StatusFilter {
  return value === 'all' || isInvoiceStatus(value)
}

export function Invoices({ invoices, clients, onCreate }: InvoicesProps) {
  const toast = useToast()
  const [query, setQuery] = useState('')
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('all')
  const [dialogOpen, setDialogOpen] = useState(false)

  const newButtonRef = useRef<HTMLButtonElement>(null)
  const searchRef = useRef<HTMLInputElement>(null)
  const ids = useId()

  const clientById = useMemo(() => new Map(clients.map((client) => [client.id, client])), [clients])

  const visibleInvoices = useMemo(() => {
    const needle = query.trim().toLowerCase()
    return invoices
      .filter((invoice) => {
        if (statusFilter !== 'all' && invoice.status !== statusFilter) return false
        if (needle === '') return true
        const client = clientById.get(invoice.clientId)
        return [invoice.number, client?.name ?? '', client?.email ?? ''].some((text) =>
          text.toLowerCase().includes(needle)
        )
      })
      .sort((a, b) => b.number.localeCompare(a.number, 'en', { numeric: true }))
  }, [invoices, query, statusFilter, clientById])

  const hasFilters = query.trim() !== '' || statusFilter !== 'all'

  const clearFilters = () => {
    setQuery('')
    setStatusFilter('all')
    searchRef.current?.focus()
  }

  const resultsSummary =
    visibleInvoices.length === invoices.length
      ? pluralize(invoices.length, 'invoice')
      : `Showing ${visibleInvoices.length} of ${pluralize(invoices.length, 'invoice')}`

  return (
    <div className="page">
      <div className="page-header">
        <div>
          <h1 className="page-title">Invoices</h1>
          <p className="page-subtitle">Track what you’ve billed, what’s due and what’s been paid.</p>
        </div>
        <button ref={newButtonRef} type="button" className="btn btn--primary" onClick={() => setDialogOpen(true)}>
          <Icon name="plus" size={16} />
          New invoice
        </button>
      </div>

      <SummaryTiles invoices={invoices} />

      <section className="card invoices-card" aria-labelledby={`${ids}-table-title`}>
        <h2 id={`${ids}-table-title`} className="sr-only">
          Invoice list
        </h2>
        <div className="toolbar" role="search" aria-label="Filter invoices">
          <div className="field toolbar__search">
            <label className="sr-only" htmlFor={`${ids}-search`}>
              Search invoices
            </label>
            <span className="input-icon">
              <Icon name="search" size={16} />
              <input
                ref={searchRef}
                id={`${ids}-search`}
                className="input"
                type="search"
                placeholder="Search by number or client"
                autoComplete="off"
                value={query}
                onChange={(event) => setQuery(event.target.value)}
              />
            </span>
          </div>
          <div className="field toolbar__filter">
            <label className="field__label toolbar__label" htmlFor={`${ids}-status`}>
              Status
            </label>
            <span className="select-wrap">
              <select
                id={`${ids}-status`}
                className="select"
                value={statusFilter}
                onChange={(event) => {
                  const next = event.target.value
                  if (isStatusFilter(next)) setStatusFilter(next)
                }}
              >
                <option value="all">All statuses</option>
                {STATUS_ORDER.map((status) => (
                  <option key={status} value={status}>
                    {STATUS_LABELS[status]}
                  </option>
                ))}
              </select>
              <Icon name="chevron-down" size={16} />
            </span>
          </div>
        </div>

        <p className="results-summary" role="status">
          {resultsSummary}
        </p>

        {visibleInvoices.length === 0 ? (
          <div className="empty-state">
            <span className="empty-state__icon">
              <Icon name={hasFilters ? 'search' : 'logo'} size={22} />
            </span>
            <h3 className="empty-state__title">{hasFilters ? 'No invoices match your filters' : 'No invoices yet'}</h3>
            <p className="empty-state__text">
              {hasFilters
                ? 'Try a different search term or status, or clear the filters to see every invoice.'
                : 'Create your first invoice to start tracking what you’re owed.'}
            </p>
            {hasFilters ? (
              <button type="button" className="btn btn--secondary" onClick={clearFilters}>
                Clear filters
              </button>
            ) : (
              <button type="button" className="btn btn--primary" onClick={() => setDialogOpen(true)}>
                <Icon name="plus" size={16} />
                New invoice
              </button>
            )}
          </div>
        ) : (
          <InvoiceTable invoices={visibleInvoices} clientById={clientById} />
        )}
      </section>

      {dialogOpen ? (
        <InvoiceDialog
          clients={clients}
          returnFocusRef={newButtonRef}
          onClose={() => setDialogOpen(false)}
          onSubmit={(input) => {
            onCreate(input)
            setDialogOpen(false)
            toast('Invoice created')
          }}
        />
      ) : null}
    </div>
  )
}
