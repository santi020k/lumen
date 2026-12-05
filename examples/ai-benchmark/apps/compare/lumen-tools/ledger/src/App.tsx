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
  Table,
  ThemeToggle,
  useThemeToggle,
  useToast
} from '@santi020k/lumen-react'
import { Icon, Plus, SearchX } from '@santi020k/lumen-react/icons'
import { useEffect, useId, useMemo, useState } from 'react'
import { clients, invoices as seedInvoices, type Invoice, type InvoiceStatus } from './data'
import { InvoiceDialog, type InvoiceDraft } from './InvoiceDialog'
import {
  createId,
  findClient,
  formatCurrency,
  formatDate,
  isInvoiceStatus,
  nextInvoiceNumber,
  statusBadgeVariant,
  statusLabel,
  statusOptions,
  sumAmounts,
  todayIso
} from './lib'

type StatusFilter = 'all' | InvoiceStatus

const NEW_INVOICE_BUTTON_ID = 'new-invoice-button'
const THEME_STORAGE_KEY = 'lumen-theme'

/** Moves focus once the native dialog has finished its own focus restoration. */
const focusById = (id: string): void => {
  window.setTimeout(() => {
    document.getElementById(id)?.focus()
  }, 0)
}

const readSavedTheme = (): string | null => {
  try {
    return window.localStorage.getItem(THEME_STORAGE_KEY)
  } catch {
    return null
  }
}

const countLabel = (count: number): string => (count === 1 ? '1 invoice' : `${count} invoices`)

export function App() {
  const id = useId()
  const toast = useToast()
  const { isDark, toggleTheme } = useThemeToggle()
  const [invoices, setInvoices] = useState<Invoice[]>(() => seedInvoices.map(invoice => ({ ...invoice })))
  const [query, setQuery] = useState('')
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('all')
  const [dialogOpen, setDialogOpen] = useState(false)
  const [dialogKey, setDialogKey] = useState(0)
  const searchId = `${id}-search`
  const statusId = `${id}-status`
  const captionId = `${id}-caption`

  // Until someone picks a theme, follow the operating system preference and its changes.
  useEffect(() => {
    const media = window.matchMedia('(prefers-color-scheme: dark)')
    const apply = (): void => {
      if (readSavedTheme() !== null) return

      const root = document.documentElement

      root.setAttribute('data-theme', media.matches ? 'dark' : 'light')
      root.classList.toggle('dark', media.matches)
    }

    apply()
    media.addEventListener('change', apply)

    return () => media.removeEventListener('change', apply)
  }, [])

  const outstanding = sumAmounts(invoices, ['sent', 'overdue'])
  const overdue = sumAmounts(invoices, ['overdue'])
  const paid = sumAmounts(invoices, ['paid'])
  const outstandingCount = invoices.filter(invoice => invoice.status === 'sent' || invoice.status === 'overdue').length
  const overdueCount = invoices.filter(invoice => invoice.status === 'overdue').length
  const paidCount = invoices.filter(invoice => invoice.status === 'paid').length

  const visibleInvoices = useMemo(() => {
    const needle = query.trim().toLocaleLowerCase()

    return invoices
      .filter(invoice => statusFilter === 'all' || invoice.status === statusFilter)
      .filter(invoice => {
        if (!needle) return true

        const client = findClient(clients, invoice.clientId)?.name ?? ''

        return [invoice.number, client].some(text => text.toLocaleLowerCase().includes(needle))
      })
      .sort((a, b) => b.number.localeCompare(a.number, 'en', { numeric: true }))
  }, [invoices, query, statusFilter])

  const filtersActive = query.trim() !== '' || statusFilter !== 'all'

  const clearFilters = (): void => {
    setQuery('')
    setStatusFilter('all')
    focusById(searchId)
  }

  const openDialog = (): void => {
    setDialogKey(key => key + 1)
    setDialogOpen(true)
  }

  const handleDialogOpenChange = (open: boolean): void => {
    setDialogOpen(open)

    if (!open) focusById(NEW_INVOICE_BUTTON_ID)
  }

  const saveInvoice = (draft: InvoiceDraft): void => {
    setInvoices(current => [
      ...current,
      { id: createId(), number: nextInvoiceNumber(current), issuedOn: todayIso(), ...draft }
    ])
    toast.create({
      title: 'Invoice created',
      description: `${formatCurrency(draft.amount)} for ${findClient(clients, draft.clientId)?.name ?? 'the client'}.`,
      variant: 'success'
    })
  }

  return (
    <div className="lg-app">
      <SkipLink href="#main">Skip to main content</SkipLink>
      <AppHeader
        sticky
        className="lg-header"
        actions={
          <ThemeToggle
            aria-label="Dark theme"
            aria-pressed={isDark}
            title={isDark ? 'Switch to light theme' : 'Switch to dark theme'}
            onClick={toggleTheme}
          />
        }
      >
        <span className="lg-brand">
          <span className="lg-brand-mark" aria-hidden="true">
            L
          </span>
          <span className="lg-brand-name">Ledger</span>
        </span>
      </AppHeader>

      <main id="main" tabIndex={-1} className="lg-main">
        <div className="lg-page">
          <header className="lg-page-header">
            <div>
              <h1 className="lg-page-title">Invoices</h1>
              <p className="lg-page-subtitle">Track what clients owe, what is late and what has been paid.</p>
            </div>
            <Button id={NEW_INVOICE_BUTTON_ID} onClick={openDialog} aria-haspopup="dialog">
              <Icon icon={Plus} />
              New invoice
            </Button>
          </header>

          <section aria-labelledby={`${id}-summary-heading`}>
            <h2 id={`${id}-summary-heading`} className="lg-visually-hidden">
              Invoice summary
            </h2>
            <StatGroup aria-label="Invoice summary" className="lg-stats">
              <Stat label="Outstanding" value={formatCurrency(outstanding)} tone="brand">
                <StatDescription>{countLabel(outstandingCount)} sent or overdue</StatDescription>
              </Stat>
              <Stat label="Overdue" value={formatCurrency(overdue)} tone={overdue > 0 ? 'danger' : 'success'}>
                <StatDescription>
                  {overdueCount > 0 ? `${countLabel(overdueCount)} past due` : 'Nothing past due'}
                </StatDescription>
              </Stat>
              <Stat label="Paid" value={formatCurrency(paid)} tone="success">
                <StatDescription>{countLabel(paidCount)} settled</StatDescription>
              </Stat>
            </StatGroup>
          </section>

          <section className="lg-section" aria-labelledby={`${id}-list-heading`}>
            <h2 id={`${id}-list-heading`} className="lg-section-title">
              All invoices
            </h2>

            <search className="lg-toolbar" aria-label="Filter invoices">
              <Field>
                <Label htmlFor={searchId}>Search</Label>
                <SearchField
                  id={searchId}
                  placeholder="Invoice number or client"
                  autoComplete="off"
                  value={query}
                  onChange={event => setQuery(event.currentTarget.value)}
                />
              </Field>
              <Field>
                <Label htmlFor={statusId}>Status</Label>
                <Select
                  id={statusId}
                  value={statusFilter}
                  onValueChange={value => setStatusFilter(isInvoiceStatus(value) ? value : 'all')}
                  options={[
                    { value: 'all', label: 'All statuses' },
                    ...statusOptions.map(option => ({ value: option.value, label: option.label }))
                  ]}
                />
              </Field>
            </search>

            <p className="lg-visually-hidden" role="status" aria-live="polite">
              {`${countLabel(visibleInvoices.length)} shown`}
            </p>

            {visibleInvoices.length === 0 ? (
              <Empty className="lg-empty">
                <Icon icon={SearchX} size="xl" />
                <h3>No invoices match</h3>
                <p>
                  {filtersActive
                    ? 'Try a different search or status, or clear the filters to see every invoice.'
                    : 'There are no invoices yet. Create one to get started.'}
                </p>
                {filtersActive ? (
                  <Button variant="outline" onClick={clearFilters}>
                    Clear filters
                  </Button>
                ) : null}
              </Empty>
            ) : (
              <Table layout="records" className="lg-table">
                <table role="table" aria-labelledby={captionId}>
                  <caption id={captionId} className="lg-visually-hidden">
                    Invoices, newest first
                  </caption>
                  <thead role="rowgroup">
                    <tr role="row">
                      <th role="columnheader" scope="col">
                        Number
                      </th>
                      <th role="columnheader" scope="col">
                        Client
                      </th>
                      <th role="columnheader" scope="col" className="lg-amount">
                        Amount
                      </th>
                      <th role="columnheader" scope="col">
                        Due date
                      </th>
                      <th role="columnheader" scope="col">
                        Status
                      </th>
                    </tr>
                  </thead>
                  <tbody role="rowgroup">
                    {visibleInvoices.map(invoice => {
                      const client = findClient(clients, invoice.clientId)

                      return (
                        <tr role="row" key={invoice.id}>
                          <td role="cell">
                            <span aria-hidden="true" className="ui-table__label">
                              Number
                            </span>
                            <strong className="lg-number">{invoice.number}</strong>
                          </td>
                          <td role="cell">
                            <span aria-hidden="true" className="ui-table__label">
                              Client
                            </span>
                            <span className="lg-cell-stack">
                              <span>{client?.name ?? 'Unknown client'}</span>
                              {client ? <span className="lg-muted lg-small">{client.email}</span> : null}
                            </span>
                          </td>
                          <td role="cell" className="lg-amount">
                            <span aria-hidden="true" className="ui-table__label">
                              Amount
                            </span>
                            <span className="lg-number">{formatCurrency(invoice.amount)}</span>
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
        </div>
      </main>

      <InvoiceDialog
        clients={clients}
        formKey={`new-${dialogKey}`}
        open={dialogOpen}
        onOpenChange={handleDialogOpenChange}
        onSave={saveInvoice}
      />
    </div>
  )
}
