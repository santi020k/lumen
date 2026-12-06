import {
  Button,
  EmptyState,
  Group,
  Modal,
  Paper,
  Select,
  SimpleGrid,
  Stack,
  Stat,
  Table,
  Text,
  TextInput,
  VisuallyHidden
} from '@mantine/core'
import { notifications } from '@mantine/notifications'
import { useMemo, useRef, useState } from 'react'
import { type Invoice, type InvoiceStatus, clients, invoices as seedInvoices } from '../../data'
import { IconFileInvoice, IconFilterOff, IconPlus, IconSearch } from '../../components/icons'
import { PageHeader } from '../../components/PageHeader/PageHeader'
import { StatusBadge } from '../../components/StatusBadge'
import { STATUS_OPTIONS, formatCurrency, formatDate, isInvoiceStatus, todayIso } from '../../lib/format'
import { type InvoiceDraft, InvoiceForm } from './InvoiceForm'
import classes from './InvoicesPage.module.css'

type StatusFilter = 'all' | InvoiceStatus

const clientById = new Map(clients.map((client) => [client.id, client]))

const STATUS_FILTER_OPTIONS = [{ value: 'all', label: 'All statuses' }, ...STATUS_OPTIONS]

function clientName(invoice: Invoice): string {
  return clientById.get(invoice.clientId)?.name ?? 'Unknown client'
}

function createId(): string {
  return typeof crypto !== 'undefined' && 'randomUUID' in crypto
    ? crypto.randomUUID()
    : `i-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`
}

function nextInvoiceNumber(current: Invoice[]): string {
  const highest = current.reduce((max, invoice) => {
    const value = Number.parseInt(invoice.number.replace(/\D/g, ''), 10)
    return Number.isNaN(value) ? max : Math.max(max, value)
  }, 1000)
  return `INV-${highest + 1}`
}

function countLabel(count: number): string {
  return `${count} ${count === 1 ? 'invoice' : 'invoices'}`
}

function sumOf(list: Invoice[]): number {
  return list.reduce((sum, invoice) => sum + invoice.amount, 0)
}

interface SummaryTileProps {
  label: string
  value: number
  caption: string
}

function SummaryTile({ label, value, caption }: SummaryTileProps) {
  return (
    <Paper withBorder p="lg">
      <Stat label={label} value={value} prefix="$" thousandSeparator="," decimalScale={2} />
      <Text size="xs" mt="xs">
        {caption}
      </Text>
    </Paper>
  )
}

export function InvoicesPage() {
  const [invoices, setInvoices] = useState<Invoice[]>(() => seedInvoices.map((invoice) => ({ ...invoice })))
  const [search, setSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('all')
  const [formOpened, setFormOpened] = useState(false)

  const newButtonRef = useRef<HTMLButtonElement>(null)
  const searchRef = useRef<HTMLInputElement>(null)

  const filtersActive = search.trim().length > 0 || statusFilter !== 'all'

  const summary = useMemo(() => {
    const outstanding = invoices.filter((invoice) => invoice.status === 'sent' || invoice.status === 'overdue')
    const overdue = invoices.filter((invoice) => invoice.status === 'overdue')
    const paid = invoices.filter((invoice) => invoice.status === 'paid')
    return {
      outstanding: { total: sumOf(outstanding), count: outstanding.length },
      overdue: { total: sumOf(overdue), count: overdue.length },
      paid: { total: sumOf(paid), count: paid.length }
    }
  }, [invoices])

  const visibleInvoices = useMemo(() => {
    const query = search.trim().toLowerCase()
    return invoices
      .filter((invoice) => statusFilter === 'all' || invoice.status === statusFilter)
      .filter((invoice) => {
        if (!query) return true
        return [invoice.number, clientName(invoice)].some((text) => text.toLowerCase().includes(query))
      })
  }, [invoices, search, statusFilter])

  const handleCreate = (draft: InvoiceDraft) => {
    const number = nextInvoiceNumber(invoices)
    setInvoices((current) => [{ ...draft, id: createId(), number, issuedOn: todayIso() }, ...current])
    notifications.show({
      title: 'Invoice created',
      message: `${number} for ${clientById.get(draft.clientId)?.name ?? 'client'}, ${formatCurrency(draft.amount)}`
    })
    setFormOpened(false)
  }

  const clearFilters = () => {
    setSearch('')
    setStatusFilter('all')
    searchRef.current?.focus()
  }

  const resultsSummary = filtersActive
    ? `Showing ${visibleInvoices.length} of ${countLabel(invoices.length)}`
    : countLabel(invoices.length)

  return (
    <>
      <PageHeader
        title="Invoices"
        description="Track what clients owe, what is overdue and what has been paid."
        actions={
          <Button ref={newButtonRef} leftSection={<IconPlus size={18} />} onClick={() => setFormOpened(true)}>
            New invoice
          </Button>
        }
      />

      <section aria-labelledby="summary-heading" className={classes.summary}>
        <VisuallyHidden component="h2" id="summary-heading">
          Summary
        </VisuallyHidden>
        <SimpleGrid cols={{ base: 1, sm: 3 }} spacing="md">
          <SummaryTile
            label="Outstanding"
            value={summary.outstanding.total}
            caption={`${countLabel(summary.outstanding.count)} sent or overdue`}
          />
          <SummaryTile
            label="Overdue"
            value={summary.overdue.total}
            caption={summary.overdue.count === 0 ? 'Nothing past due' : `${countLabel(summary.overdue.count)} past due`}
          />
          <SummaryTile label="Paid" value={summary.paid.total} caption={`${countLabel(summary.paid.count)} paid`} />
        </SimpleGrid>
      </section>

      <section aria-labelledby="invoices-heading">
        <VisuallyHidden component="h2" id="invoices-heading">
          All invoices
        </VisuallyHidden>

        <div className={classes.toolbar} role="search" aria-label="Filter invoices">
          <TextInput
            ref={searchRef}
            type="search"
            aria-label="Search invoices"
            placeholder="Search by number or client"
            leftSection={<IconSearch size={16} />}
            value={search}
            onChange={(event) => setSearch(event.currentTarget.value)}
          />
          <Select
            aria-label="Filter by status"
            placeholder="Status"
            data={STATUS_FILTER_OPTIONS}
            allowDeselect={false}
            value={statusFilter}
            onChange={(value) => setStatusFilter(isInvoiceStatus(value) ? value : 'all')}
          />
        </div>

        <Text size="sm" mb="sm" aria-live="polite" role="status">
          {resultsSummary}
        </Text>

        {visibleInvoices.length === 0 ? (
          <Paper withBorder p="xl">
            {filtersActive ? (
              <EmptyState
                icon={<IconFilterOff size={24} />}
                withIndicatorBackground
                title="No invoices match your filters"
                description="Try another search term or status, or clear the filters to see every invoice."
              >
                <EmptyState.Actions>
                  <Button variant="default" onClick={clearFilters}>
                    Clear filters
                  </Button>
                </EmptyState.Actions>
              </EmptyState>
            ) : (
              <EmptyState
                icon={<IconFileInvoice size={24} />}
                withIndicatorBackground
                title="No invoices yet"
                description="Create an invoice to start tracking what clients owe."
              />
            )}
          </Paper>
        ) : (
          <>
            <Paper withBorder visibleFrom="sm" className={classes.tablePaper}>
              <Table.ScrollContainer minWidth={600}>
                <Table highlightOnHover aria-label="Invoices">
                  <Table.Thead>
                    <Table.Tr>
                      <Table.Th scope="col">Number</Table.Th>
                      <Table.Th scope="col">Client</Table.Th>
                      <Table.Th scope="col" className={classes.amountCell}>
                        Amount
                      </Table.Th>
                      <Table.Th scope="col">Due date</Table.Th>
                      <Table.Th scope="col">Status</Table.Th>
                    </Table.Tr>
                  </Table.Thead>
                  <Table.Tbody>
                    {visibleInvoices.map((invoice) => (
                      <Table.Tr key={invoice.id}>
                        <Table.Th scope="row" className={classes.nowrap}>
                          <Text size="sm" fw={600} c="var(--mantine-color-bright)">
                            {invoice.number}
                          </Text>
                        </Table.Th>
                        <Table.Td>{clientName(invoice)}</Table.Td>
                        <Table.Td className={classes.amountCell}>{formatCurrency(invoice.amount)}</Table.Td>
                        <Table.Td className={classes.nowrap}>
                          <time dateTime={invoice.dueDate}>{formatDate(invoice.dueDate)}</time>
                        </Table.Td>
                        <Table.Td>
                          <StatusBadge status={invoice.status} />
                        </Table.Td>
                      </Table.Tr>
                    ))}
                  </Table.Tbody>
                </Table>
              </Table.ScrollContainer>
            </Paper>

            <Stack component="ul" gap="sm" hiddenFrom="sm" className={classes.cardList} aria-label="Invoices">
              {visibleInvoices.map((invoice) => (
                <Paper component="li" withBorder p="md" key={invoice.id}>
                  <Group justify="space-between" align="flex-start" wrap="nowrap" gap="sm">
                    <Stack gap={4} className={classes.cardMain}>
                      <Text component="h3" size="sm" fw={600} c="var(--mantine-color-bright)">
                        {invoice.number}
                      </Text>
                      <Text size="sm" truncate>
                        {clientName(invoice)}
                      </Text>
                    </Stack>
                    <Text size="sm" fw={600} c="var(--mantine-color-bright)" className={classes.amount}>
                      {formatCurrency(invoice.amount)}
                    </Text>
                  </Group>
                  <Group justify="space-between" gap="sm" mt="sm">
                    <StatusBadge status={invoice.status} />
                    <Text size="xs" className={classes.nowrap}>
                      Due <time dateTime={invoice.dueDate}>{formatDate(invoice.dueDate)}</time>
                    </Text>
                  </Group>
                </Paper>
              ))}
            </Stack>
          </>
        )}
      </section>

      <Modal
        opened={formOpened}
        onClose={() => setFormOpened(false)}
        title="New invoice"
        size="lg"
        closeOnClickOutside={false}
        returnFocus={false}
        onExitTransitionEnd={() => newButtonRef.current?.focus()}
      >
        <InvoiceForm onSubmit={handleCreate} onCancel={() => setFormOpened(false)} />
      </Modal>
    </>
  )
}
