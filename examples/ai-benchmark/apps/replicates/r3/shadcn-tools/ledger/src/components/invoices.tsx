import { useMemo, useState } from 'react'
import { FileSearchIcon, SearchIcon } from 'lucide-react'

import type { Client, Invoice, InvoiceStatus } from '@/data'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Empty, EmptyContent, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle } from '@/components/ui/empty'
import { Field, FieldLabel } from '@/components/ui/field'
import { Input } from '@/components/ui/input'
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectTrigger,
  SelectValue
} from '@/components/ui/select'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { InvoiceDialog, type InvoiceInput } from '@/components/invoice-dialog'
import { formatDate, formatMoney, isInvoiceStatus, statusLabels, statusOrder } from '@/lib/format'

interface InvoicesProps {
  invoices: Invoice[]
  clients: Client[]
  onCreate: (input: InvoiceInput) => void
}

type StatusFilter = InvoiceStatus | 'all'

const statusVariant: Record<InvoiceStatus, 'default' | 'secondary' | 'destructive' | 'outline'> = {
  draft: 'outline',
  sent: 'secondary',
  paid: 'default',
  overdue: 'destructive'
}

const filterItems = [{ value: 'all', label: 'All statuses' }, ...statusOrder.map(s => ({ value: s, label: statusLabels[s] }))]

function StatTile({ title, value, hint }: { title: string; value: string; hint: string }) {
  return (
    <Card size="sm">
      <CardHeader>
        <CardDescription>{title}</CardDescription>
        <CardTitle className="text-2xl font-semibold tabular-nums">{value}</CardTitle>
      </CardHeader>
      <CardContent className="text-sm text-muted-foreground">{hint}</CardContent>
    </Card>
  )
}

function sum(list: Invoice[]): number {
  return list.reduce((total, i) => total + i.amount, 0)
}

export function Invoices({ invoices, clients, onCreate }: InvoicesProps) {
  const [query, setQuery] = useState('')
  const [status, setStatus] = useState<StatusFilter>('all')

  const clientById = useMemo(() => new Map(clients.map(c => [c.id, c])), [clients])

  const outstanding = invoices.filter(i => i.status === 'sent' || i.status === 'overdue')
  const overdue = invoices.filter(i => i.status === 'overdue')
  const paid = invoices.filter(i => i.status === 'paid')

  const visible = useMemo(() => {
    const q = query.trim().toLowerCase()
    return invoices
      .filter(i => status === 'all' || i.status === status)
      .filter(i => {
        if (!q) return true
        const client = clientById.get(i.clientId)?.name ?? ''
        return i.number.toLowerCase().includes(q) || client.toLowerCase().includes(q)
      })
      .sort((a, b) => a.dueDate.localeCompare(b.dueDate))
  }, [invoices, status, query, clientById])

  function clearFilters() {
    setQuery('')
    setStatus('all')
  }

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-semibold">Invoices</h1>
        <InvoiceDialog clients={clients} onSubmit={onCreate} />
      </div>

      <section aria-label="Key figures" className="grid-tiles">
        <StatTile
          title="Outstanding"
          value={formatMoney(sum(outstanding))}
          hint={`${outstanding.length} sent or overdue`}
        />
        <StatTile title="Overdue" value={formatMoney(sum(overdue))} hint={`${overdue.length} past due`} />
        <StatTile title="Paid" value={formatMoney(sum(paid))} hint={`${paid.length} settled`} />
      </section>

      <form
        role="search"
        aria-label="Filter invoices"
        className="flex flex-col gap-3 sm:flex-row sm:items-end"
        onSubmit={e => e.preventDefault()}
      >
        <Field className="sm:max-w-xs">
          <FieldLabel htmlFor="invoice-search">Search</FieldLabel>
          <div className="relative">
            <SearchIcon
              aria-hidden="true"
              className="pointer-events-none absolute top-1/2 left-2.5 size-4 -translate-y-1/2 text-muted-foreground"
            />
            <Input
              id="invoice-search"
              type="search"
              className="pl-8"
              placeholder="Number or client"
              value={query}
              onChange={e => setQuery(e.target.value)}
            />
          </div>
        </Field>
        <Field className="sm:w-44">
          <FieldLabel htmlFor="invoice-status-filter">Status</FieldLabel>
          <Select
            items={filterItems}
            value={status}
            onValueChange={value => {
              if (value === 'all' || isInvoiceStatus(value)) setStatus(value)
            }}
          >
            <SelectTrigger id="invoice-status-filter" className="w-full">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectGroup>
                {filterItems.map(item => (
                  <SelectItem key={item.value} value={item.value}>
                    {item.label}
                  </SelectItem>
                ))}
              </SelectGroup>
            </SelectContent>
          </Select>
        </Field>
      </form>

      {visible.length === 0 ? (
        <Empty className="border">
          <EmptyHeader>
            <EmptyMedia variant="icon">
              <FileSearchIcon />
            </EmptyMedia>
            <EmptyTitle>No invoices found</EmptyTitle>
            <EmptyDescription>Nothing matches your search and filters.</EmptyDescription>
          </EmptyHeader>
          <EmptyContent>
            <Button variant="outline" onClick={clearFilters}>
              Clear filters
            </Button>
          </EmptyContent>
        </Empty>
      ) : (
        <div className="rounded-xl border">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Number</TableHead>
                <TableHead>Client</TableHead>
                <TableHead className="text-right">Amount</TableHead>
                <TableHead className="hidden sm:table-cell">Due date</TableHead>
                <TableHead>Status</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {visible.map(i => (
                <TableRow key={i.id}>
                  <TableCell className="font-medium">{i.number}</TableCell>
                  <TableCell className="max-w-0 min-w-24 whitespace-normal sm:max-w-none">
                    <div>{clientById.get(i.clientId)?.name ?? 'Unknown client'}</div>
                    <div className="text-xs text-muted-foreground sm:hidden">Due {formatDate(i.dueDate)}</div>
                  </TableCell>
                  <TableCell className="text-right tabular-nums">{formatMoney(i.amount)}</TableCell>
                  <TableCell className="hidden sm:table-cell">
                    <time dateTime={i.dueDate}>{formatDate(i.dueDate)}</time>
                  </TableCell>
                  <TableCell>
                    <Badge variant={statusVariant[i.status]}>{statusLabels[i.status]}</Badge>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      )}
    </div>
  )
}
