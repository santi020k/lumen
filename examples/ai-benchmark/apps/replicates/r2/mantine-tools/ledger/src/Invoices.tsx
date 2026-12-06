import { useState } from 'react'
import { Badge, Button, Group, Paper, Select, SimpleGrid, Stack, Table, Text, TextInput, Title } from '@mantine/core'
import { clients } from './data'
import type { Invoice, InvoiceStatus } from './data'
import { formatDate, formatMoney, isStatus, STATUS_META, STATUS_OPTIONS, toast } from './format'
import { PlusIcon } from './icons'
import { InvoiceFormModal } from './InvoiceFormModal'
import type { InvoiceInput } from './InvoiceFormModal'

interface InvoicesProps {
  invoices: Invoice[]
  onChange: (invoices: Invoice[]) => void
}

type StatusFilter = 'all' | InvoiceStatus

const FILTER_OPTIONS = [{ value: 'all', label: 'All statuses' }, ...STATUS_OPTIONS]

function isStatusFilter(value: string | null): value is StatusFilter {
  return value === 'all' || isStatus(value)
}

function clientName(id: string): string {
  return clients.find(client => client.id === id)?.name ?? 'Unknown client'
}

function sum(invoices: Invoice[], statuses: InvoiceStatus[]): number {
  return invoices.filter(i => statuses.includes(i.status)).reduce((total, i) => total + i.amount, 0)
}

function todayIso(): string {
  const now = new Date()
  const month = String(now.getMonth() + 1).padStart(2, '0')
  const day = String(now.getDate()).padStart(2, '0')
  return `${now.getFullYear()}-${month}-${day}`
}

interface TileProps {
  label: string
  value: string
}

function Tile({ label, value }: TileProps) {
  return (
    <Paper withBorder p="md" radius="md" component="dl" m={0}>
      <Text component="dt" size="sm" fw={500}>
        {label}
      </Text>
      <Text component="dd" m={0} mt="xs" fz={28} fw={700} lh={1.1} c="var(--mantine-color-bright)">
        {value}
      </Text>
    </Paper>
  )
}

export function Invoices({ invoices, onChange }: InvoicesProps) {
  const [search, setSearch] = useState('')
  const [status, setStatus] = useState<StatusFilter>('all')
  const [formOpened, setFormOpened] = useState(false)

  const query = search.trim().toLowerCase()
  const visible = invoices.filter(invoice => {
    const matches =
      !query ||
      invoice.number.toLowerCase().includes(query) ||
      clientName(invoice.clientId).toLowerCase().includes(query)
    return matches && (status === 'all' || invoice.status === status)
  })
  const filtersActive = query !== '' || status !== 'all'

  const clearFilters = () => {
    setSearch('')
    setStatus('all')
  }

  const save = (input: InvoiceInput) => {
    const last = invoices.reduce((max, i) => Math.max(max, Number(i.number.replace(/\D/g, '')) || 0), 1000)
    onChange([...invoices, { id: `i${Date.now()}`, number: `INV-${last + 1}`, issuedOn: todayIso(), ...input }])
    setFormOpened(false)
    toast('Invoice created')
  }

  return (
    <Stack gap="lg">
      <Group justify="space-between" align="flex-end">
        <div>
          <Title order={1} size="h2">
            Invoices
          </Title>
          <Text size="sm">Track what is owed, overdue and paid.</Text>
        </div>
        <Button leftSection={<PlusIcon />} onClick={() => setFormOpened(true)}>
          New invoice
        </Button>
      </Group>

      <SimpleGrid cols={{ base: 1, xs: 3 }} component="section" aria-label="Key figures">
        <Tile label="Outstanding" value={formatMoney(sum(invoices, ['sent', 'overdue']))} />
        <Tile label="Overdue" value={formatMoney(sum(invoices, ['overdue']))} />
        <Tile label="Paid" value={formatMoney(sum(invoices, ['paid']))} />
      </SimpleGrid>

      <Group align="flex-end" gap="md" role="search" aria-label="Filter invoices">
        <TextInput
          label="Search"
          placeholder="Search by number or client"
          value={search}
          onChange={event => setSearch(event.currentTarget.value)}
          style={{ flex: '1 1 14rem' }}
        />
        <Select
          label="Status"
          placeholder="Filter by status"
          allowDeselect={false}
          data={FILTER_OPTIONS}
          value={status}
          onChange={value => {
            if (isStatusFilter(value)) setStatus(value)
          }}
          style={{ flex: '1 1 10rem' }}
        />
      </Group>

      {visible.length === 0 ? (
        <Paper withBorder p="xl" radius="md">
          <Stack align="center" gap="sm">
            <Title order={2} size="h4">
              {filtersActive ? 'No invoices match your filters' : 'No invoices yet'}
            </Title>
            <Text size="sm" ta="center">
              {filtersActive ? 'Try a different search term or status.' : 'Create your first invoice to get started.'}
            </Text>
            {filtersActive ? (
              <Button variant="default" onClick={clearFilters}>
                Clear filters
              </Button>
            ) : (
              <Button onClick={() => setFormOpened(true)}>New invoice</Button>
            )}
          </Stack>
        </Paper>
      ) : (
        <Paper withBorder radius="md">
          <Table.ScrollContainer minWidth={560} type="native" tabIndex={0} role="region" aria-label="Invoices table">
            <Table verticalSpacing="sm">
              <Table.Thead>
                <Table.Tr>
                  <Table.Th scope="col">Number</Table.Th>
                  <Table.Th scope="col">Client</Table.Th>
                  <Table.Th scope="col" ta="end">
                    Amount
                  </Table.Th>
                  <Table.Th scope="col">Due date</Table.Th>
                  <Table.Th scope="col">Status</Table.Th>
                </Table.Tr>
              </Table.Thead>
              <Table.Tbody>
                {visible.map(invoice => {
                  const meta = STATUS_META[invoice.status]
                  return (
                    <Table.Tr key={invoice.id}>
                      <Table.Th scope="row" fw={600} style={{ whiteSpace: 'nowrap' }}>
                        {invoice.number}
                      </Table.Th>
                      <Table.Td>{clientName(invoice.clientId)}</Table.Td>
                      <Table.Td ta="end" style={{ whiteSpace: 'nowrap' }}>
                        {formatMoney(invoice.amount)}
                      </Table.Td>
                      <Table.Td style={{ whiteSpace: 'nowrap' }}>
                        <time dateTime={invoice.dueDate}>{formatDate(invoice.dueDate)}</time>
                      </Table.Td>
                      <Table.Td>
                        <Badge color={meta.color} autoContrast>
                          {meta.label}
                        </Badge>
                      </Table.Td>
                    </Table.Tr>
                  )
                })}
              </Table.Tbody>
            </Table>
          </Table.ScrollContainer>
        </Paper>
      )}

      <InvoiceFormModal opened={formOpened} onClose={() => setFormOpened(false)} onSave={save} />
    </Stack>
  )
}
