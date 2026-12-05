import { useRef, useState } from 'react'
import { CircleCheckIcon, ClockIcon, FileSearchIcon, PlusIcon, SearchIcon, TriangleAlertIcon } from 'lucide-react'
import type { ComponentType, SVGProps } from 'react'

import { Button } from '@/components/ui/button'
import { Card, CardAction, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Empty, EmptyContent, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle } from '@/components/ui/empty'
import { InputGroup, InputGroupAddon, InputGroupInput } from '@/components/ui/input-group'
import { Select, SelectContent, SelectGroup, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Table, TableBody, TableCaption, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { toast } from '@/components/ui/toast'
import { InvoiceFormDialog, type InvoiceFormValues } from '@/components/invoice-form-dialog'
import { StatusBadge } from '@/components/status-badge'
import type { Client, Invoice, InvoiceStatus } from '@/data'
import { formatCurrency, formatDate, isInvoiceStatus, statusLabels, statusOrder } from '@/lib/format'

type StatusFilter = 'all' | InvoiceStatus

const statusFilterItems: Array<{ label: string; value: StatusFilter }> = [
  { label: 'All statuses', value: 'all' },
  ...statusOrder.map((s) => ({ label: statusLabels[s], value: s }))
]

interface InvoicesProps {
  invoices: Invoice[]
  clients: Client[]
  onCreate: (values: InvoiceFormValues) => Invoice
}

interface StatTileProps {
  title: string
  value: string
  detail: string
  icon: ComponentType<SVGProps<SVGSVGElement>>
}

function StatTile({ title, value, detail, icon: Icon }: StatTileProps) {
  return (
    <Card>
      <CardHeader>
        <CardTitle>
          <h3>{title}</h3>
        </CardTitle>
        <CardAction>
          <Icon aria-hidden="true" className="size-4 text-muted-foreground" />
        </CardAction>
      </CardHeader>
      <CardContent className="flex flex-col gap-1">
        <p className="font-heading text-2xl font-semibold tabular-nums">{value}</p>
        <p className="text-muted-foreground">{detail}</p>
      </CardContent>
    </Card>
  )
}

function countLabel(count: number): string {
  return count === 1 ? '1 invoice' : `${count} invoices`
}

function summarize(invoices: Invoice[], statuses: InvoiceStatus[]) {
  const matching = invoices.filter((i) => statuses.includes(i.status))
  return { total: matching.reduce((sum, i) => sum + i.amount, 0), count: matching.length }
}

export function Invoices({ invoices, clients, onCreate }: InvoicesProps) {
  const [query, setQuery] = useState('')
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('all')
  const [formOpen, setFormOpen] = useState(false)
  const searchRef = useRef<HTMLInputElement>(null)

  const clientById = new Map(clients.map((c) => [c.id, c]))
  const clientName = (id: string) => clientById.get(id)?.name ?? 'Unknown client'

  const outstanding = summarize(invoices, ['sent', 'overdue'])
  const overdue = summarize(invoices, ['overdue'])
  const paid = summarize(invoices, ['paid'])

  const normalizedQuery = query.trim().toLowerCase()
  const filtersActive = normalizedQuery !== '' || statusFilter !== 'all'

  const visible = invoices
    .filter((i) => statusFilter === 'all' || i.status === statusFilter)
    .filter((i) => {
      if (normalizedQuery === '') return true
      return (
        i.number.toLowerCase().includes(normalizedQuery) ||
        clientName(i.clientId).toLowerCase().includes(normalizedQuery)
      )
    })

  const clearFilters = () => {
    setQuery('')
    setStatusFilter('all')
    searchRef.current?.focus()
  }

  const handleSubmit = (values: InvoiceFormValues) => {
    const invoice = onCreate(values)
    toast.add({
      title: 'Invoice created',
      description: `${invoice.number} · ${clientName(invoice.clientId)} · ${formatCurrency(invoice.amount)}`,
      type: 'success'
    })
    setFormOpen(false)
  }

  return (
    <div className="page-section">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div className="flex flex-col gap-1">
          <h1 className="font-heading text-2xl font-semibold tracking-tight">Invoices</h1>
          <p className="text-muted-foreground">
            {countLabel(invoices.length)} across {clients.length} clients.
          </p>
        </div>
        <InvoiceFormDialog
          open={formOpen}
          onOpenChange={setFormOpen}
          clients={clients}
          onSubmit={handleSubmit}
          triggerContent={
            <>
              <PlusIcon data-icon="inline-start" aria-hidden="true" />
              New invoice
            </>
          }
        />
      </div>

      <section aria-labelledby="summary-heading">
        <h2 id="summary-heading" className="sr-only">
          Summary
        </h2>
        <div className="stat-grid">
          <StatTile
            title="Outstanding"
            value={formatCurrency(outstanding.total)}
            detail={`${countLabel(outstanding.count)} sent or overdue`}
            icon={ClockIcon}
          />
          <StatTile
            title="Overdue"
            value={formatCurrency(overdue.total)}
            detail={overdue.count === 0 ? 'Nothing past due' : `${countLabel(overdue.count)} past due`}
            icon={TriangleAlertIcon}
          />
          <StatTile
            title="Paid"
            value={formatCurrency(paid.total)}
            detail={`${countLabel(paid.count)} settled`}
            icon={CircleCheckIcon}
          />
        </div>
      </section>

      <section aria-labelledby="invoices-heading" className="page-section">
        <h2 id="invoices-heading" className="sr-only">
          All invoices
        </h2>
        <search className="filter-bar">
          <InputGroup className="sm:max-w-xs">
            <InputGroupInput
              ref={searchRef}
              type="search"
              placeholder="Search by number or client"
              aria-label="Search invoices"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
            />
            <InputGroupAddon>
              <SearchIcon aria-hidden="true" />
            </InputGroupAddon>
          </InputGroup>
          <Select
            items={statusFilterItems}
            value={statusFilter}
            onValueChange={(value) => {
              if (value === 'all' || isInvoiceStatus(value)) setStatusFilter(value)
            }}
          >
            <SelectTrigger aria-label="Filter by status" className="w-full sm:w-40">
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

        <p className="sr-only" role="status">
          {visible.length} of {countLabel(invoices.length)} shown
        </p>

        <Card className="py-0">
          <CardContent className="px-0">
            {visible.length === 0 ? (
              <Empty>
                <EmptyHeader>
                  <EmptyMedia variant="icon">
                    <FileSearchIcon aria-hidden="true" />
                  </EmptyMedia>
                  <EmptyTitle>{filtersActive ? 'No matching invoices' : 'No invoices yet'}</EmptyTitle>
                  <EmptyDescription>
                    {filtersActive
                      ? 'Nothing matches your search and status filter. Try different terms or clear the filters.'
                      : 'Create your first invoice with the “New invoice” button.'}
                  </EmptyDescription>
                </EmptyHeader>
                {filtersActive && (
                  <EmptyContent>
                    <Button variant="outline" onClick={clearFilters}>
                      Clear filters
                    </Button>
                  </EmptyContent>
                )}
              </Empty>
            ) : (
              <Table>
                <TableCaption className="sr-only">Invoices, newest first</TableCaption>
                <TableHeader>
                  <TableRow>
                    <TableHead className="pl-4">Number</TableHead>
                    <TableHead className="hidden md:table-cell">Client</TableHead>
                    <TableHead className="text-right">Amount</TableHead>
                    <TableHead className="hidden sm:table-cell">Due date</TableHead>
                    <TableHead className="pr-4">Status</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {visible.map((invoice) => {
                    const name = clientName(invoice.clientId)
                    return (
                      <TableRow key={invoice.id}>
                        <TableCell className="py-3 pl-4 whitespace-normal">
                          <div className="flex min-w-0 flex-col gap-0.5">
                            <span className="font-medium tabular-nums">{invoice.number}</span>
                            <span className="text-xs text-muted-foreground md:hidden">{name}</span>
                            <span className="text-xs text-muted-foreground sm:hidden">
                              Due <time dateTime={invoice.dueDate}>{formatDate(invoice.dueDate)}</time>
                            </span>
                          </div>
                        </TableCell>
                        <TableCell className="hidden py-3 md:table-cell">{name}</TableCell>
                        <TableCell className="py-3 text-right font-medium tabular-nums">
                          {formatCurrency(invoice.amount)}
                        </TableCell>
                        <TableCell className="hidden py-3 sm:table-cell">
                          <time dateTime={invoice.dueDate}>{formatDate(invoice.dueDate)}</time>
                        </TableCell>
                        <TableCell className="py-3 pr-4">
                          <StatusBadge status={invoice.status} />
                        </TableCell>
                      </TableRow>
                    )
                  })}
                </TableBody>
              </Table>
            )}
          </CardContent>
        </Card>
      </section>
    </div>
  )
}
