import { useMemo, useState } from 'react'
import { SearchIcon, SearchXIcon } from 'lucide-react'
import { clients, type Invoice, type InvoiceStatus } from '@/data'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Empty, EmptyContent, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle } from '@/components/ui/empty'
import { Input } from '@/components/ui/input'
import { Select, SelectContent, SelectGroup, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { InvoiceDialog } from '@/components/invoice-dialog'
import { formatCurrency, formatDate, isStatus, statusBadgeVariant, statusLabels } from '@/lib/format'

type StatusFilter = InvoiceStatus | 'all'

const filterOptions: { value: StatusFilter; label: string }[] = [
  { value: 'all', label: 'All statuses' },
  ...(Object.keys(statusLabels) as InvoiceStatus[]).map((value) => ({ value, label: statusLabels[value] }))
]

const clientName = (id: string) => clients.find((c) => c.id === id)?.name ?? 'Unknown client'

interface InvoicesProps {
  invoices: Invoice[]
  onCreate: (invoice: Invoice) => void
}

export function Invoices({ invoices, onCreate }: InvoicesProps) {
  const [query, setQuery] = useState('')
  const [status, setStatus] = useState<StatusFilter>('all')

  const visible = useMemo(() => {
    const q = query.trim().toLowerCase()
    return invoices
      .filter((i) => status === 'all' || i.status === status)
      .filter((i) => !q || i.number.toLowerCase().includes(q) || clientName(i.clientId).toLowerCase().includes(q))
  }, [invoices, query, status])

  const clearFilters = () => {
    setQuery('')
    setStatus('all')
  }

  const highest = Math.max(0, ...invoices.map((i) => Number(i.number.replace('INV-', '')) || 0))
  const nextNumber = 'INV-' + String(highest + 1)

  return (
    <>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-semibold tracking-tight">Invoices</h1>
        <InvoiceDialog nextNumber={nextNumber} onSave={onCreate} />
      </div>

      <div role="search" className="flex flex-col gap-2 sm:flex-row">
        <div className="relative flex-1">
          <SearchIcon aria-hidden="true" className="pointer-events-none absolute top-1/2 left-2.5 size-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            type="search"
            aria-label="Search invoices"
            placeholder="Search by number or client"
            className="pl-8"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
        </div>
        <Select
          items={filterOptions}
          value={status}
          onValueChange={(value) => {
            if (value === 'all' || isStatus(value)) setStatus(value)
          }}
        >
          <SelectTrigger aria-label="Filter by status" className="w-full sm:w-44">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectGroup>
              {filterOptions.map((o) => (
                <SelectItem key={o.value} value={o.value}>
                  {o.label}
                </SelectItem>
              ))}
            </SelectGroup>
          </SelectContent>
        </Select>
      </div>

      {visible.length === 0 ? (
        <Empty className="border">
          <EmptyHeader>
            <EmptyMedia variant="icon">
              <SearchXIcon />
            </EmptyMedia>
            <EmptyTitle>No invoices found</EmptyTitle>
            <EmptyDescription>Nothing matches your search or filter.</EmptyDescription>
          </EmptyHeader>
          <EmptyContent>
            <Button variant="outline" onClick={clearFilters}>
              Clear filters
            </Button>
          </EmptyContent>
        </Empty>
      ) : (
        <div className="rounded-xl border bg-card">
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
              {visible.map((i) => (
                <TableRow key={i.id}>
                  <TableCell className="py-3 font-medium">{i.number}</TableCell>
                  <TableCell className="py-3 whitespace-normal">
                    {clientName(i.clientId)}
                    <span className="block text-xs text-muted-foreground sm:hidden">
                      Due <time dateTime={i.dueDate}>{formatDate(i.dueDate)}</time>
                    </span>
                  </TableCell>
                  <TableCell className="py-3 text-right tabular-nums">{formatCurrency(i.amount)}</TableCell>
                  <TableCell className="hidden py-3 sm:table-cell">
                    <time dateTime={i.dueDate}>{formatDate(i.dueDate)}</time>
                  </TableCell>
                  <TableCell className="py-3">
                    <Badge variant={statusBadgeVariant[i.status]}>{statusLabels[i.status]}</Badge>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      )}
    </>
  )
}
