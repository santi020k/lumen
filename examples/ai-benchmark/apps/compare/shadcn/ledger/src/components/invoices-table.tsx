import { useMemo, useRef, useState } from 'react'
import { FileSearchIcon, PlusIcon, SearchIcon } from 'lucide-react'

import { StatusBadge } from '@/components/status-badge'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { Empty, EmptyContent, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle } from '@/components/ui/empty'
import { InputGroup, InputGroupAddon, InputGroupInput } from '@/components/ui/input-group'
import { Select, SelectContent, SelectGroup, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import type { Client, Invoice, InvoiceStatus } from '@/data'
import { formatCurrency, formatDate } from '@/lib/format'
import { clientById, statusLabels, statusOrder } from '@/lib/invoices'

type StatusFilter = 'all' | InvoiceStatus

const statusFilterItems: { label: string; value: StatusFilter }[] = [
  { label: 'All statuses', value: 'all' },
  ...statusOrder.map((status) => ({ label: statusLabels[status], value: status }))
]

interface InvoicesTableProps {
  invoices: readonly Invoice[]
  clients: readonly Client[]
  onNewInvoice: (trigger: HTMLElement) => void
}

export function InvoicesTable({ invoices, clients, onNewInvoice }: InvoicesTableProps) {
  const [query, setQuery] = useState('')
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('all')
  const searchRef = useRef<HTMLInputElement>(null)

  const visible = useMemo(() => {
    const needle = query.trim().toLowerCase()

    return invoices
      .filter((invoice) => statusFilter === 'all' || invoice.status === statusFilter)
      .filter((invoice) => {
        if (!needle) return true
        const client = clientById(clients, invoice.clientId)?.name ?? ''

        return invoice.number.toLowerCase().includes(needle) || client.toLowerCase().includes(needle)
      })
      .sort((a, b) => b.number.localeCompare(a.number))
  }, [invoices, clients, query, statusFilter])

  const filtersActive = query.trim() !== '' || statusFilter !== 'all'

  function clearFilters() {
    setQuery('')
    setStatusFilter('all')
    searchRef.current?.focus()
  }

  return (
    <section aria-labelledby="invoices-heading" className="section-stack">
      <h2 id="invoices-heading" className="font-heading text-lg font-semibold tracking-tight">
        All invoices
      </h2>

      <search className="toolbar" aria-label="Filter invoices">
        <InputGroup>
          <InputGroupAddon>
            <SearchIcon aria-hidden="true" />
          </InputGroupAddon>
          <InputGroupInput
            ref={searchRef}
            type="search"
            aria-label="Search invoices"
            placeholder="Search by number or client"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
          />
        </InputGroup>

        <Select
          items={statusFilterItems}
          value={statusFilter}
          onValueChange={(value) => {
            if (value) setStatusFilter(value)
          }}
        >
          <SelectTrigger aria-label="Filter by status" className="w-full">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectGroup>
              {statusFilterItems.map((item) => (
                <SelectItem key={item.value} value={item.value}>
                  {item.label}
                </SelectItem>
              ))}
            </SelectGroup>
          </SelectContent>
        </Select>
      </search>

      <p className="text-sm text-muted-foreground" aria-live="polite">
        Showing {visible.length} of {invoices.length} {invoices.length === 1 ? 'invoice' : 'invoices'}
      </p>

      {visible.length === 0 ? (
        <Card>
          <Empty>
            <EmptyHeader>
              <EmptyMedia variant="icon">
                <FileSearchIcon aria-hidden="true" />
              </EmptyMedia>
              <EmptyTitle>{filtersActive ? 'No matching invoices' : 'No invoices yet'}</EmptyTitle>
              <EmptyDescription>
                {filtersActive
                  ? 'Nothing matches your search and status filter. Try different terms or clear the filters.'
                  : 'Create your first invoice to start tracking payments.'}
              </EmptyDescription>
            </EmptyHeader>
            <EmptyContent>
              {filtersActive ? (
                <Button variant="outline" onClick={clearFilters}>
                  Clear filters
                </Button>
              ) : (
                <Button onClick={(event) => onNewInvoice(event.currentTarget)}>
                  <PlusIcon data-icon="inline-start" aria-hidden="true" />
                  New invoice
                </Button>
              )}
            </EmptyContent>
          </Empty>
        </Card>
      ) : (
        <Card className="py-0">
          <Table>
            <caption className="sr-only">Invoices, newest first</caption>
            <TableHeader>
              <TableRow>
                <TableHead className="pl-4">Number</TableHead>
                <TableHead className="hidden sm:table-cell">Client</TableHead>
                <TableHead className="pr-4 text-right sm:pr-2">Amount</TableHead>
                <TableHead className="hidden md:table-cell">Due date</TableHead>
                <TableHead className="hidden pr-4 sm:table-cell">Status</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {visible.map((invoice) => {
                const clientName = clientById(clients, invoice.clientId)?.name ?? 'Unknown client'

                return (
                  <TableRow key={invoice.id}>
                    <TableCell className="py-3 pl-4 whitespace-normal">
                      <div className="flex min-w-0 flex-col gap-1">
                        <span className="font-medium tabular-nums">{invoice.number}</span>
                        <span className="text-xs break-words text-muted-foreground sm:hidden">{clientName}</span>
                        <span className="text-xs text-muted-foreground md:hidden">
                          Due <time dateTime={invoice.dueDate}>{formatDate(invoice.dueDate)}</time>
                        </span>
                        <span className="sm:hidden">
                          <StatusBadge status={invoice.status} />
                        </span>
                      </div>
                    </TableCell>
                    <TableCell className="hidden py-3 sm:table-cell">{clientName}</TableCell>
                    <TableCell className="py-3 pr-4 text-right align-top font-medium tabular-nums sm:pr-2 sm:align-middle">
                      {formatCurrency(invoice.amount)}
                    </TableCell>
                    <TableCell className="hidden py-3 md:table-cell">
                      <time dateTime={invoice.dueDate}>{formatDate(invoice.dueDate)}</time>
                    </TableCell>
                    <TableCell className="hidden py-3 pr-4 sm:table-cell">
                      <StatusBadge status={invoice.status} />
                    </TableCell>
                  </TableRow>
                )
              })}
            </TableBody>
          </Table>
        </Card>
      )}
    </section>
  )
}
