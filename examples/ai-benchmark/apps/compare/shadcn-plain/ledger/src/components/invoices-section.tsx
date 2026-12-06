import { useMemo, useRef, useState } from 'react'
import { FilePlusIcon, PlusIcon, SearchIcon, SearchXIcon } from 'lucide-react'
import { toast } from 'sonner'
import type { Client, Invoice, InvoiceStatus } from '@/data'
import { cn } from '@/lib/utils'
import { formatCurrency, formatDate } from '@/lib/format'
import { isInvoiceStatus, statusBadgeClasses, statusLabels, statusOptions } from '@/lib/invoice-meta'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { Empty, EmptyContent, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle } from '@/components/ui/empty'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Table, TableBody, TableCaption, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { InvoiceFormDialog, type InvoiceFormValues } from '@/components/invoice-form-dialog'

type StatusFilter = InvoiceStatus | 'all'

const statusFilterItems: ReadonlyArray<{ value: StatusFilter; label: string }> = [
  { value: 'all', label: 'All statuses' },
  ...statusOptions
]

interface InvoicesSectionProps {
  invoices: readonly Invoice[]
  clients: readonly Client[]
  onCreate: (values: InvoiceFormValues) => void
}

export function InvoicesSection({ invoices, clients, onCreate }: InvoicesSectionProps) {
  const [query, setQuery] = useState('')
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('all')
  const [formOpen, setFormOpen] = useState(false)
  const [formKey, setFormKey] = useState(0)

  const newButtonRef = useRef<HTMLButtonElement>(null)
  const returnFocusRef = useRef<HTMLElement | null>(null)
  const searchRef = useRef<HTMLInputElement>(null)

  const clientById = useMemo(() => new Map(clients.map((c) => [c.id, c])), [clients])

  const visible = useMemo(() => {
    const q = query.trim().toLowerCase()
    return invoices
      .filter((invoice) => statusFilter === 'all' || invoice.status === statusFilter)
      .filter((invoice) => {
        if (!q) return true
        const client = clientById.get(invoice.clientId)?.name ?? ''
        return invoice.number.toLowerCase().includes(q) || client.toLowerCase().includes(q)
      })
      .sort((a, b) => b.number.localeCompare(a.number, 'en', { numeric: true }))
  }, [invoices, query, statusFilter, clientById])

  const filtersActive = query.trim() !== '' || statusFilter !== 'all'

  const clearFilters = () => {
    setQuery('')
    setStatusFilter('all')
    searchRef.current?.focus()
  }

  const openCreate = (trigger: HTMLElement | null) => {
    returnFocusRef.current = trigger ?? newButtonRef.current
    setFormKey((key) => key + 1)
    setFormOpen(true)
  }

  const handleSubmit = (values: InvoiceFormValues) => {
    onCreate(values)
    setFormOpen(false)
    toast.success('Invoice created')
  }

  return (
    <section aria-labelledby="invoices-heading" className="page-stack">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div className="flex flex-col gap-1">
          <h2 id="invoices-heading" className="text-lg font-semibold tracking-tight">
            All invoices
          </h2>
          <p className="text-sm text-muted-foreground">Search by invoice number or client, or narrow by status.</p>
        </div>
        <Button
          ref={newButtonRef}
          onClick={(event) => openCreate(event.currentTarget)}
          size="lg"
          className="self-start sm:self-auto"
        >
          <PlusIcon aria-hidden="true" data-icon="inline-start" />
          New invoice
        </Button>
      </div>

      <search aria-label="Filter invoices" className="filter-bar">
        <div className="flex flex-col gap-2">
          <Label htmlFor="invoice-search">Search</Label>
          <div className="relative">
            <SearchIcon
              className="pointer-events-none absolute top-1/2 left-2.5 size-4 -translate-y-1/2 text-muted-foreground"
              aria-hidden="true"
            />
            <Input
              ref={searchRef}
              id="invoice-search"
              type="search"
              placeholder="Invoice number or client"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              className="h-9 pl-8"
            />
          </div>
        </div>
        <div className="flex flex-col gap-2">
          <Label id="status-filter-label" htmlFor="status-filter">
            Status
          </Label>
          <Select
            items={statusFilterItems}
            value={statusFilter}
            onValueChange={(value) => {
              if (value === 'all' || isInvoiceStatus(value)) setStatusFilter(value)
            }}
          >
            <SelectTrigger id="status-filter" aria-labelledby="status-filter-label" className="h-9! w-full sm:w-44">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {statusFilterItems.map((item) => (
                <SelectItem key={item.value} value={item.value}>
                  {item.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </search>

      <p className="text-sm text-muted-foreground" aria-live="polite" aria-atomic="true">
        Showing {visible.length} of {invoices.length} {invoices.length === 1 ? 'invoice' : 'invoices'}
      </p>

      <Card className="py-0">
        {visible.length === 0 ? (
          <Empty className="py-12">
            <EmptyHeader>
              <EmptyMedia variant="icon">
                {filtersActive ? <SearchXIcon aria-hidden="true" /> : <FilePlusIcon aria-hidden="true" />}
              </EmptyMedia>
              <EmptyTitle>
                <h3>{filtersActive ? 'No invoices match your filters' : 'No invoices yet'}</h3>
              </EmptyTitle>
              <EmptyDescription>
                {filtersActive
                  ? 'Try a different search term or status, or clear the filters to see everything.'
                  : 'Create your first invoice to start tracking what you’re owed.'}
              </EmptyDescription>
            </EmptyHeader>
            <EmptyContent>
              {filtersActive ? (
                <Button variant="outline" onClick={clearFilters}>
                  Clear filters
                </Button>
              ) : (
                <Button onClick={(event) => openCreate(event.currentTarget)}>
                  <PlusIcon aria-hidden="true" data-icon="inline-start" />
                  New invoice
                </Button>
              )}
            </EmptyContent>
          </Empty>
        ) : (
          <Table className="table-fixed md:table-auto">
            <TableCaption className="sr-only">Invoices, newest first</TableCaption>
            <TableHeader className="bg-muted/50">
              <TableRow className="hover:bg-transparent">
                <TableHead scope="col" className="pl-4">
                  Invoice
                </TableHead>
                <TableHead scope="col" className="hidden md:table-cell">
                  Client
                </TableHead>
                <TableHead scope="col" className="w-24 text-right md:w-auto">
                  Amount
                </TableHead>
                <TableHead scope="col" className="hidden md:table-cell">
                  Due date
                </TableHead>
                <TableHead scope="col" className="w-24 pr-4 md:w-auto">
                  Status
                </TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {visible.map((invoice) => {
                const clientName = clientById.get(invoice.clientId)?.name ?? 'Unknown client'
                return (
                  <TableRow key={invoice.id}>
                    <TableCell className="py-3 pl-4 whitespace-normal">
                      <div className="flex min-w-0 flex-col gap-1">
                        <span className="font-medium tabular-nums">{invoice.number}</span>
                        <span className="text-xs break-words text-muted-foreground md:hidden">
                          {clientName} · Due{' '}
                          <time dateTime={invoice.dueDate}>{formatDate(invoice.dueDate)}</time>
                        </span>
                      </div>
                    </TableCell>
                    <TableCell className="hidden py-3 md:table-cell">{clientName}</TableCell>
                    <TableCell className="py-3 text-right font-medium tabular-nums">
                      {formatCurrency(invoice.amount)}
                    </TableCell>
                    <TableCell className="hidden py-3 tabular-nums md:table-cell">
                      <time dateTime={invoice.dueDate}>{formatDate(invoice.dueDate)}</time>
                    </TableCell>
                    <TableCell className="py-3 pr-4">
                      <Badge className={cn('border-transparent', statusBadgeClasses[invoice.status])}>
                        {statusLabels[invoice.status]}
                      </Badge>
                    </TableCell>
                  </TableRow>
                )
              })}
            </TableBody>
          </Table>
        )}
      </Card>

      <InvoiceFormDialog
        open={formOpen}
        onOpenChange={setFormOpen}
        clients={clients}
        onSubmit={handleSubmit}
        returnFocusRef={returnFocusRef}
        formKey={formKey}
      />
    </section>
  )
}
