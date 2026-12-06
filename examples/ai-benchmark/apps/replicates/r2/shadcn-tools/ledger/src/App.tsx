import { useMemo, useRef, useState } from 'react'
import { FileSearchIcon, PlusIcon, SearchIcon } from 'lucide-react'

import { clients, invoices as seedInvoices, type Invoice, type InvoiceStatus } from '@/data'
import { AppHeader } from '@/components/app-header'
import { InvoiceFormDialog, type InvoiceValues } from '@/components/invoice-form-dialog'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Empty, EmptyContent, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle } from '@/components/ui/empty'
import { Field, FieldLabel } from '@/components/ui/field'
import { Input } from '@/components/ui/input'
import { Select, SelectContent, SelectGroup, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { Toaster, toast } from '@/components/ui/toast'
import { formatDate, formatMoney, isStatus, statusLabels, statusOrder } from '@/lib/format'
import { ThemeProvider } from '@/lib/theme'

type StatusFilter = 'all' | InvoiceStatus

const statusVariant: Record<InvoiceStatus, 'default' | 'secondary' | 'destructive' | 'outline'> = {
  draft: 'secondary',
  sent: 'outline',
  paid: 'default',
  overdue: 'destructive'
}

const filterItems = [
  { value: 'all', label: 'All statuses' },
  ...statusOrder.map(s => ({ value: s, label: statusLabels[s] }))
]

const clientName = (id: string) => clients.find(c => c.id === id)?.name ?? 'Unknown client'

let nextNumber = 1048

function sum(list: Invoice[], statuses: InvoiceStatus[]): number {
  return list.filter(i => statuses.includes(i.status)).reduce((total, i) => total + i.amount, 0)
}

export function App() {
  const [invoices, setInvoices] = useState<Invoice[]>(() => [...seedInvoices])
  const [query, setQuery] = useState('')
  const [status, setStatus] = useState<StatusFilter>('all')
  const [formOpen, setFormOpen] = useState(false)
  const newButton = useRef<HTMLButtonElement>(null)

  const totals = useMemo(
    () => [
      { label: 'Outstanding', value: sum(invoices, ['sent', 'overdue']), note: 'Sent and overdue invoices' },
      { label: 'Overdue', value: sum(invoices, ['overdue']), note: 'Past their due date' },
      { label: 'Paid', value: sum(invoices, ['paid']), note: 'Payments received' }
    ],
    [invoices]
  )

  const needle = query.trim().toLowerCase()
  const visible = invoices
    .filter(i => status === 'all' || i.status === status)
    .filter(
      i => !needle || i.number.toLowerCase().includes(needle) || clientName(i.clientId).toLowerCase().includes(needle)
    )

  function clearFilters() {
    setQuery('')
    setStatus('all')
  }

  function handleSubmit(values: InvoiceValues) {
    const number = `INV-${nextNumber}`
    nextNumber += 1
    const today = new Date().toISOString().slice(0, 10)
    setInvoices(prev => [...prev, { id: `i-${number}`, number, issuedOn: today, ...values }])
    toast.add({ title: 'Invoice created', type: 'success' })
    setFormOpen(false)
  }

  return (
    <ThemeProvider>
      <Toaster>
        <AppHeader />
        <main className="mx-auto flex w-full max-w-6xl flex-col gap-6 px-4 py-6">
          <div className="flex flex-wrap items-end justify-between gap-3">
            <div className="flex min-w-0 flex-col gap-1">
              <h1 className="font-heading text-2xl font-semibold tracking-tight">Invoices</h1>
              <p className="text-muted-foreground">Track what is owed, overdue and paid.</p>
            </div>
            <Button ref={newButton} onClick={() => setFormOpen(true)}>
              <PlusIcon data-icon="inline-start" />
              New invoice
            </Button>
          </div>

          <section aria-label="Summary" className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            {totals.map(t => (
              <Card key={t.label}>
                <CardHeader>
                  <CardDescription>{t.label}</CardDescription>
                  <CardTitle className="text-2xl tabular-nums">{formatMoney(t.value)}</CardTitle>
                </CardHeader>
                <CardContent className="text-sm text-muted-foreground">{t.note}</CardContent>
              </Card>
            ))}
          </section>

          <section aria-label="Invoices" className="flex flex-col gap-4">
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-[1fr_14rem]">
              <Field>
                <FieldLabel htmlFor="invoice-search">Search invoices</FieldLabel>
                <div className="relative">
                  <SearchIcon
                    className="pointer-events-none absolute top-1/2 left-2.5 size-4 -translate-y-1/2 text-muted-foreground"
                    aria-hidden="true"
                  />
                  <Input
                    id="invoice-search"
                    type="search"
                    placeholder="Number or client"
                    className="pl-8"
                    value={query}
                    onChange={e => setQuery(e.target.value)}
                  />
                </div>
              </Field>
              <Field>
                <FieldLabel htmlFor="invoice-status-filter">Status</FieldLabel>
                <Select
                  items={filterItems}
                  value={status}
                  onValueChange={v => {
                    if (v === 'all' || isStatus(v)) setStatus(v)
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
            </div>

            <p className="text-muted-foreground" role="status" aria-live="polite">
              Showing {visible.length} of {invoices.length} invoices
            </p>

            {visible.length === 0 ? (
              <Empty className="border">
                <EmptyHeader>
                  <EmptyMedia variant="icon">
                    <FileSearchIcon />
                  </EmptyMedia>
                  <EmptyTitle>No invoices found</EmptyTitle>
                  <EmptyDescription>Nothing matches your search and filter.</EmptyDescription>
                </EmptyHeader>
                <EmptyContent>
                  <Button variant="outline" onClick={clearFilters}>
                    Clear filters
                  </Button>
                </EmptyContent>
              </Empty>
            ) : (
              <Card className="py-0">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Number</TableHead>
                      <TableHead>Client</TableHead>
                      <TableHead className="text-right">Amount</TableHead>
                      <TableHead>Due date</TableHead>
                      <TableHead>Status</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {visible.map(i => (
                      <TableRow key={i.id}>
                        <TableCell className="py-3 font-medium">{i.number}</TableCell>
                        <TableCell className="py-3">{clientName(i.clientId)}</TableCell>
                        <TableCell className="py-3 text-right tabular-nums">{formatMoney(i.amount)}</TableCell>
                        <TableCell className="py-3">{formatDate(i.dueDate)}</TableCell>
                        <TableCell className="py-3">
                          <Badge variant={statusVariant[i.status]}>{statusLabels[i.status]}</Badge>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </Card>
            )}
          </section>
        </main>
        <InvoiceFormDialog open={formOpen} onOpenChange={setFormOpen} onSubmit={handleSubmit} returnFocusTo={newButton} />
      </Toaster>
    </ThemeProvider>
  )
}
