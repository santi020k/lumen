import { useEffect, useLayoutEffect, useMemo, useRef, useState, type MouseEvent } from 'react'
import {
  AppHeader,
  Badge,
  Button,
  Empty,
  Field,
  Label,
  SearchField,
  Select,
  SkipLink,
  Stat,
  StatDescription,
  StatGroup,
  StatLabel,
  StatValue,
  Table,
  ThemeToggle,
  ToastProvider,
  useThemeToggle,
  useToast
} from '@santi020k/lumen-react'
import { Icon, Plus } from '@santi020k/lumen-react/icons'
import { clients, invoices as seedInvoices, type Invoice, type InvoiceStatus } from './data'
import { InvoiceDialog, type InvoiceInput } from './InvoiceDialog'
import {
  formatCurrency,
  formatDate,
  isInvoiceStatus,
  statusBadgeVariant,
  statusLabel,
  statusOptions,
  todayDateOnly
} from './lib/format'

type StatusFilter = 'all' | InvoiceStatus

const statusFilterOptions = [{ label: 'All statuses', value: 'all' }, ...statusOptions]

const columns = ['Number', 'Client', 'Amount', 'Due date', 'Status'] as const

const sumAmounts = (list: Invoice[]): number => list.reduce((sum, invoice) => sum + invoice.amount, 0)

const countLabel = (count: number): string => `${count} ${count === 1 ? 'invoice' : 'invoices'}`

const hasSavedTheme = (): boolean => {
  try {
    const saved = window.localStorage.getItem('lumen-theme')

    return saved === 'light' || saved === 'dark'
  } catch {
    return false
  }
}

const nextInvoiceNumber = (list: Invoice[]): string => {
  const highest = list.reduce((max, invoice) => {
    const value = Number(invoice.number.replace(/\D/g, ''))

    return Number.isFinite(value) && value > max ? value : max
  }, 1000)

  return `INV-${highest + 1}`
}

function Shell() {
  const toast = useToast()
  const [invoices, setInvoices] = useState<Invoice[]>(() => seedInvoices.map(invoice => ({ ...invoice })))
  const [query, setQuery] = useState('')
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('all')
  const [formOpen, setFormOpen] = useState(false)
  const [formKey, setFormKey] = useState(0)

  const mainRef = useRef<HTMLElement>(null)
  const searchRef = useRef<HTMLInputElement>(null)
  const newButtonRef = useRef<HTMLButtonElement>(null)
  const returnFocusRef = useRef<HTMLElement | null>(null)

  const { isDark, setTheme, toggleTheme } = useThemeToggle()
  const setThemeRef = useRef(setTheme)

  useLayoutEffect(() => {
    setThemeRef.current = setTheme
  })

  // Start from the operating system theme when the visitor has not picked one yet.
  useEffect(() => {
    if (hasSavedTheme()) return

    setThemeRef.current(window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light')
  }, [])

  const clientById = useMemo(() => new Map(clients.map(client => [client.id, client])), [])

  const totals = useMemo(() => {
    const outstanding = invoices.filter(invoice => invoice.status === 'sent' || invoice.status === 'overdue')
    const overdue = invoices.filter(invoice => invoice.status === 'overdue')
    const paid = invoices.filter(invoice => invoice.status === 'paid')

    return {
      outstanding: { amount: sumAmounts(outstanding), count: outstanding.length },
      overdue: { amount: sumAmounts(overdue), count: overdue.length },
      paid: { amount: sumAmounts(paid), count: paid.length }
    }
  }, [invoices])

  const visibleInvoices = useMemo(() => {
    const needle = query.trim().toLocaleLowerCase()

    return invoices
      .filter(invoice => statusFilter === 'all' || invoice.status === statusFilter)
      .filter(invoice => {
        if (!needle) return true

        const client = clientById.get(invoice.clientId)

        return [invoice.number, client?.name ?? '', client?.email ?? ''].some(text =>
          text.toLocaleLowerCase().includes(needle)
        )
      })
      .toSorted((a, b) => b.number.localeCompare(a.number, 'en', { numeric: true }))
  }, [clientById, invoices, query, statusFilter])

  const hasFilters = query.trim() !== '' || statusFilter !== 'all'

  const restoreFocus = (): void => {
    const target = returnFocusRef.current

    window.setTimeout(() => {
      if (target?.isConnected) target.focus()
      else newButtonRef.current?.focus()
    }, 0)
  }

  const openCreate = (trigger: HTMLElement): void => {
    returnFocusRef.current = trigger

    setFormKey(key => key + 1)

    setFormOpen(true)
  }

  const handleFormOpenChange = (next: boolean): void => {
    setFormOpen(next)

    if (!next) restoreFocus()
  }

  const handleSave = (input: InvoiceInput): void => {
    setInvoices(current => [
      ...current,
      {
        ...input,
        id: `i-${Date.now().toString(36)}`,
        issuedOn: todayDateOnly(),
        number: nextInvoiceNumber(current)
      }
    ])

    toast.create({ title: 'Invoice created', variant: 'success' })

    setFormOpen(false)

    restoreFocus()
  }

  const clearFilters = (): void => {
    setQuery('')

    setStatusFilter('all')

    searchRef.current?.focus()
  }

  const skipToMain = (event: MouseEvent<HTMLAnchorElement>): void => {
    event.preventDefault()

    mainRef.current?.focus()
  }

  return (
    <>
      <SkipLink href="#main" onClick={skipToMain}>
        Skip to main content
      </SkipLink>
      <AppHeader
        sticky
        actions={<ThemeToggle aria-label="Dark theme" aria-pressed={isDark} onClick={toggleTheme} />}
        className="lg-header"
      >
        <a className="lg-brand" href="#main" onClick={skipToMain}>
          Ledger
        </a>
      </AppHeader>

      <main className="lg-main" id="main" ref={mainRef} tabIndex={-1}>
        <div className="lg-page">
          <header className="lg-page-header">
            <div className="lg-page-header__text">
              <h1 className="lg-page-title">Invoices</h1>
              <p className="lg-page-lede">Track what clients owe, what is late and what has been paid.</p>
            </div>
            <Button ref={newButtonRef} onClick={event => openCreate(event.currentTarget)}>
              <Icon icon={Plus} />
              New invoice
            </Button>
          </header>

          <section aria-label="Summary" className="lg-section">
            <StatGroup className="lg-stats">
              <Stat as="article" tone="brand">
                <StatLabel>Outstanding</StatLabel>
                <StatValue className="lg-tabular">{formatCurrency(totals.outstanding.amount)}</StatValue>
                <StatDescription>{countLabel(totals.outstanding.count)} sent or overdue</StatDescription>
              </Stat>
              <Stat as="article" tone={totals.overdue.count > 0 ? 'danger' : 'default'}>
                <StatLabel>Overdue</StatLabel>
                <StatValue className="lg-tabular">{formatCurrency(totals.overdue.amount)}</StatValue>
                <StatDescription>
                  {totals.overdue.count > 0 ? `${countLabel(totals.overdue.count)} past due` : 'Nothing past due'}
                </StatDescription>
              </Stat>
              <Stat as="article" tone="success">
                <StatLabel>Paid</StatLabel>
                <StatValue className="lg-tabular">{formatCurrency(totals.paid.amount)}</StatValue>
                <StatDescription>{countLabel(totals.paid.count)} settled</StatDescription>
              </Stat>
            </StatGroup>
          </section>

          <section aria-label="Invoices" className="lg-section">
            <search className="lg-toolbar">
              <Field>
                <Label htmlFor="invoice-search">Search invoices</Label>
                <SearchField
                  id="invoice-search"
                  placeholder="Invoice number or client"
                  ref={searchRef}
                  value={query}
                  onChange={event => setQuery(event.target.value)}
                />
              </Field>
              <Field>
                <Label htmlFor="status-filter">Status</Label>
                <Select
                  id="status-filter"
                  options={statusFilterOptions}
                  value={statusFilter}
                  onValueChange={value => {
                    if (value === 'all' || isInvoiceStatus(value)) setStatusFilter(value)
                  }}
                />
              </Field>
            </search>

            <p aria-live="polite" className="lg-result-count" role="status">
              Showing {visibleInvoices.length} of {countLabel(invoices.length)}
            </p>

            {visibleInvoices.length === 0 ? (
              <Empty>
                <h3>{hasFilters ? 'No invoices match your filters' : 'No invoices yet'}</h3>
                <p>
                  {hasFilters
                    ? 'Try a different search term or status, or clear the filters to see every invoice.'
                    : 'Create an invoice to start tracking what clients owe.'}
                </p>
                {hasFilters ? (
                  <Button variant="outline" onClick={clearFilters}>
                    Clear filters
                  </Button>
                ) : (
                  <Button onClick={event => openCreate(event.currentTarget)}>
                    <Icon icon={Plus} />
                    New invoice
                  </Button>
                )}
              </Empty>
            ) : (
              <Table layout="records">
                <table aria-label="Invoices" role="table">
                  <thead role="rowgroup">
                    <tr role="row">
                      {columns.map(column => (
                        <th key={column} role="columnheader" scope="col">
                          {column}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody role="rowgroup">
                    {visibleInvoices.map(invoice => {
                      const client = clientById.get(invoice.clientId)

                      return (
                        <tr key={invoice.id} role="row">
                          <td role="cell">
                            <span aria-hidden="true" className="ui-table__label">
                              Number
                            </span>
                            <span className="lg-invoice-number">{invoice.number}</span>
                          </td>
                          <td role="cell">
                            <span aria-hidden="true" className="ui-table__label">
                              Client
                            </span>
                            <span className="lg-client">
                              <span className="lg-client__name">{client?.name ?? 'Unknown client'}</span>
                              {client && <span className="lg-client__email">{client.email}</span>}
                            </span>
                          </td>
                          <td role="cell">
                            <span aria-hidden="true" className="ui-table__label">
                              Amount
                            </span>
                            <span className="lg-amount">{formatCurrency(invoice.amount)}</span>
                          </td>
                          <td role="cell">
                            <span aria-hidden="true" className="ui-table__label">
                              Due date
                            </span>
                            <time dateTime={invoice.dueDate}>{formatDate(invoice.dueDate)}</time>
                          </td>
                          <td role="cell">
                            <span aria-hidden="true" className="ui-table__label">
                              Status
                            </span>
                            <Badge variant={statusBadgeVariant(invoice.status)}>{statusLabel(invoice.status)}</Badge>
                          </td>
                        </tr>
                      )
                    })}
                  </tbody>
                </table>
              </Table>
            )}
          </section>

          <InvoiceDialog
            clients={clients}
            formKey={formKey}
            open={formOpen}
            onOpenChange={handleFormOpenChange}
            onSave={handleSave}
          />
        </div>
      </main>
    </>
  )
}

export function App() {
  return (
    <ToastProvider maxCount={4} placement="bottom-right">
      <Shell />
    </ToastProvider>
  )
}
