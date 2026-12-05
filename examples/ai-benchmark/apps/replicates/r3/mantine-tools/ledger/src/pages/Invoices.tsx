import { useMemo, useRef, useState } from 'react'
import { Box, Button, EmptyState, Flex, Group, Paper, Select, SimpleGrid, Stack, Stat, Table, Text, TextInput } from '@mantine/core'
import { notifications } from '@mantine/notifications'
import type { Invoice, InvoiceStatus } from '../data'
import { InvoiceFormModal } from '../components/InvoiceFormModal'
import type { InvoiceValues } from '../components/InvoiceFormModal'
import { PageHeader } from '../components/PageHeader'
import { StatusBadge } from '../components/StatusBadge'
import { clientName, formatDate, formatMoney, isStatus, statusOptions } from '../format'
import { PlusIcon, ReceiptIcon, SearchIcon } from '../icons'

interface InvoicesProps {
  invoices: Invoice[]
  onCreate: (values: InvoiceValues) => Invoice
}

const sumBy = (items: Invoice[], statuses: InvoiceStatus[]): number =>
  items.filter((i) => statuses.includes(i.status)).reduce((total, i) => total + i.amount, 0)

export function Invoices({ invoices, onCreate }: InvoicesProps) {
  const [query, setQuery] = useState('')
  const [status, setStatus] = useState<InvoiceStatus | null>(null)
  const [formOpened, setFormOpened] = useState(false)
  const returnFocusTo = useRef<HTMLElement | null>(null)

  const outstanding = sumBy(invoices, ['sent', 'overdue'])
  const overdue = sumBy(invoices, ['overdue'])
  const paid = sumBy(invoices, ['paid'])

  const visible = useMemo(() => {
    const needle = query.trim().toLowerCase()
    return invoices
      .filter((i) => (status ? i.status === status : true))
      .filter((i) => (needle ? `${i.number} ${clientName(i.clientId)}`.toLowerCase().includes(needle) : true))
  }, [invoices, query, status])

  const clearFilters = () => {
    setQuery('')
    setStatus(null)
  }

  const restoreFocus = () => {
    const target = returnFocusTo.current
    if (target?.isConnected) target.focus()
  }

  const handleSubmit = (values: InvoiceValues) => {
    const created = onCreate(values)
    notifications.show({ title: 'Invoice created', message: `${created.number} for ${clientName(created.clientId)}` })
    setFormOpened(false)
  }

  return (
    <Stack gap="xl">
      <Group justify="space-between" align="flex-end" gap="md">
        <PageHeader title="Invoices" description="Track what is owed, overdue and paid." />
        <Button
          leftSection={<PlusIcon size={16} />}
          onClick={(e) => {
            returnFocusTo.current = e.currentTarget
            setFormOpened(true)
          }}
        >
          New invoice
        </Button>
      </Group>

      <SimpleGrid cols={{ base: 1, xs: 3 }} spacing="lg" component="section" aria-label="Summary">
        <Paper withBorder p="lg">
          <Stat label="Outstanding" value={outstanding} prefix="$" thousandSeparator="," />
        </Paper>
        <Paper withBorder p="lg">
          <Stat label="Overdue" value={overdue} prefix="$" thousandSeparator="," />
        </Paper>
        <Paper withBorder p="lg">
          <Stat label="Paid" value={paid} prefix="$" thousandSeparator="," />
        </Paper>
      </SimpleGrid>

      <Flex gap="sm" wrap="wrap" role="search" aria-label="Filter invoices">
        <TextInput
          className="toolbar-search"
          aria-label="Search invoices"
          placeholder="Search by number or client"
          leftSection={<SearchIcon size={16} />}
          value={query}
          onChange={(e) => setQuery(e.currentTarget.value)}
        />
        <Select
          className="toolbar-select"
          aria-label="Filter by status"
          placeholder="All statuses"
          data={statusOptions}
          clearable
          value={status}
          onChange={(v) => setStatus(isStatus(v) ? v : null)}
        />
      </Flex>

      {visible.length === 0 ? (
        <Paper withBorder p="xl">
          <EmptyState
            icon={<ReceiptIcon size={28} />}
            title="No invoices match"
            description="Try a different search or status filter."
          >
            <EmptyState.Actions>
              <Button variant="default" onClick={clearFilters}>
                Clear filters
              </Button>
            </EmptyState.Actions>
          </EmptyState>
        </Paper>
      ) : (
        <>
          <Paper withBorder visibleFrom="sm">
            <Table verticalSpacing="md" highlightOnHover tabularNums aria-label="Invoices">
              <Table.Thead>
                <Table.Tr>
                  <Table.Th scope="col">Number</Table.Th>
                  <Table.Th scope="col">Client</Table.Th>
                  <Table.Th scope="col" ta="right">
                    Amount
                  </Table.Th>
                  <Table.Th scope="col">Due date</Table.Th>
                  <Table.Th scope="col">Status</Table.Th>
                </Table.Tr>
              </Table.Thead>
              <Table.Tbody>
                {visible.map((i) => (
                  <Table.Tr key={i.id}>
                    <Table.Th scope="row" fw={500}>
                      {i.number}
                    </Table.Th>
                    <Table.Td>{clientName(i.clientId)}</Table.Td>
                    <Table.Td ta="right" className="nowrap">
                      {formatMoney(i.amount)}
                    </Table.Td>
                    <Table.Td className="nowrap">{formatDate(i.dueDate)}</Table.Td>
                    <Table.Td>
                      <StatusBadge status={i.status} />
                    </Table.Td>
                  </Table.Tr>
                ))}
              </Table.Tbody>
            </Table>
          </Paper>

          <Stack component="ul" className="plain-list" gap="sm" hiddenFrom="sm" aria-label="Invoices">
            {visible.map((i) => (
              <li key={i.id}>
                <Paper withBorder p="md">
                  <Group justify="space-between" wrap="nowrap" align="flex-start" gap="xs">
                    <Box className="shrinkable">
                      <Text fw={600} c="var(--mantine-color-bright)">
                        {i.number}
                      </Text>
                      <Text size="sm">{clientName(i.clientId)}</Text>
                    </Box>
                    <StatusBadge status={i.status} />
                  </Group>
                  <Group justify="space-between" mt="sm" gap="xs">
                    <Text size="sm">
                      Due <span className="nowrap">{formatDate(i.dueDate)}</span>
                    </Text>
                    <Text fw={600} c="var(--mantine-color-bright)" className="nowrap">
                      {formatMoney(i.amount)}
                    </Text>
                  </Group>
                </Paper>
              </li>
            ))}
          </Stack>
        </>
      )}

      <InvoiceFormModal
        opened={formOpened}
        onClose={() => setFormOpened(false)}
        onExitTransitionEnd={restoreFocus}
        onSubmit={handleSubmit}
      />
    </Stack>
  )
}
