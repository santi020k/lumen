import { useMemo, useRef, useState } from 'react'
import {
  ActionIcon,
  AppShell,
  Badge,
  Button,
  Group,
  Modal,
  Paper,
  Select,
  SimpleGrid,
  Stack,
  Table,
  Text,
  TextInput,
  Title,
  useComputedColorScheme,
  useMantineColorScheme
} from '@mantine/core'
import { notifications } from '@mantine/notifications'
import { clients, invoices as seedInvoices, type Invoice } from './data'
import { InvoiceForm, type InvoiceValues } from './InvoiceForm'
import { formatDate, formatMoney, statusMeta, statusOptions } from './utils'
import classes from './App.module.css'

const statusFilterOptions = [{ value: 'all', label: 'All statuses' }, ...statusOptions]

function clientName(id: string): string {
  return clients.find((c) => c.id === id)?.name ?? 'Unknown client'
}

function Tile({ label, value }: { label: string; value: string }) {
  return (
    <Paper withBorder p="lg" component="section" aria-label={label}>
      <Text size="sm" fw={500}>
        {label}
      </Text>
      <Text fz={28} fw={700} lh={1.2} c="var(--mantine-color-bright)">
        {value}
      </Text>
    </Paper>
  )
}

function nextNumber(list: Invoice[]): string {
  const max = list.reduce((m, i) => Math.max(m, Number(i.number.replace(/\D/g, '')) || 0), 1000)
  return `INV-${max + 1}`
}

export function App() {
  const [invoices, setInvoices] = useState<Invoice[]>(seedInvoices)
  const [query, setQuery] = useState('')
  const [status, setStatus] = useState<string>('all')
  const [formOpen, setFormOpen] = useState(false)
  const newButtonRef = useRef<HTMLButtonElement>(null)
  const { setColorScheme } = useMantineColorScheme()
  const computed = useComputedColorScheme('light')
  const dark = computed === 'dark'

  const sum = (...statuses: Invoice['status'][]) =>
    invoices.filter((i) => statuses.includes(i.status)).reduce((s, i) => s + i.amount, 0)

  const visible = useMemo(() => {
    const q = query.trim().toLowerCase()
    return invoices
      .filter((i) => (status === 'all' ? true : i.status === status))
      .filter(
        (i) => !q || i.number.toLowerCase().includes(q) || clientName(i.clientId).toLowerCase().includes(q)
      )
  }, [invoices, query, status])

  const filtersActive = query !== '' || status !== 'all'
  const clearFilters = () => {
    setQuery('')
    setStatus('all')
  }

  const save = (values: InvoiceValues) => {
    const created: Invoice = {
      id: crypto.randomUUID(),
      number: nextNumber(invoices),
      issuedOn: new Date().toISOString().slice(0, 10),
      ...values
    }
    setInvoices((list) => [...list, created])
    setFormOpen(false)
    notifications.show({ title: 'Invoice created', message: created.number })
  }

  return (
    <AppShell header={{ height: 60 }} padding="md">
      <AppShell.Header>
        <Group h="100%" px="md" justify="space-between" wrap="nowrap">
          <Text component="h1" fw={700} size="lg" className={classes.brand} c="var(--mantine-color-bright)">
            Ledger
          </Text>
          <ActionIcon
            variant="default"
            size="lg"
            onClick={() => setColorScheme(dark ? 'light' : 'dark')}
            aria-label={dark ? 'Switch to light theme' : 'Switch to dark theme'}
          >
            <span aria-hidden="true">{dark ? '☀' : '☾'}</span>
          </ActionIcon>
        </Group>
      </AppShell.Header>

      <AppShell.Main>
        <div className={classes.page}>
          <Stack gap="xl">
            <Group justify="space-between" align="flex-end">
              <Title order={2} size="h2">
                Invoices
              </Title>
              <Button ref={newButtonRef} onClick={() => setFormOpen(true)}>
                New invoice
              </Button>
            </Group>

            <SimpleGrid cols={{ base: 1, xs: 3 }} spacing="md">
              <Tile label="Outstanding" value={formatMoney(sum('sent', 'overdue'))} />
              <Tile label="Overdue" value={formatMoney(sum('overdue'))} />
              <Tile label="Paid" value={formatMoney(sum('paid'))} />
            </SimpleGrid>

            <div className={classes.filters} role="search" aria-label="Filter invoices">
              <TextInput
                aria-label="Search invoices"
                placeholder="Search by number or client"
                value={query}
                onChange={(e) => setQuery(e.currentTarget.value)}
              />
              <Select
                aria-label="Filter by status"
                data={statusFilterOptions}
                value={status}
                onChange={(v) => setStatus(v ?? 'all')}
                allowDeselect={false}
              />
            </div>

            {visible.length === 0 ? (
              <Paper withBorder p="xl" component="section" aria-label="No results">
                <Stack align="center" gap="sm">
                  <Title order={3} size="h4">
                    No invoices found
                  </Title>
                  <Text size="sm" ta="center">
                    {filtersActive
                      ? 'No invoices match your search or filters.'
                      : 'There are no invoices yet. Create the first one.'}
                  </Text>
                  {filtersActive && (
                    <Button variant="default" onClick={clearFilters}>
                      Clear filters
                    </Button>
                  )}
                </Stack>
              </Paper>
            ) : (
              <Paper withBorder>
                <Table verticalSpacing="md" horizontalSpacing="sm" highlightOnHover layout="fixed">
                  <Table.Thead>
                    <Table.Tr>
                      <Table.Th w={110}>Number</Table.Th>
                      <Table.Th visibleFrom="sm">Client</Table.Th>
                      <Table.Th className={classes.amount} w={110}>
                        Amount
                      </Table.Th>
                      <Table.Th visibleFrom="sm" w={130}>
                        Due date
                      </Table.Th>
                      <Table.Th w={110}>Status</Table.Th>
                    </Table.Tr>
                  </Table.Thead>
                  <Table.Tbody>
                    {visible.map((i) => (
                      <Table.Tr key={i.id}>
                        <Table.Td>
                          <Text size="sm" fw={500} c="var(--mantine-color-bright)" className={classes.nowrap}>
                            {i.number}
                          </Text>
                          <Text size="xs" hiddenFrom="sm">
                            {clientName(i.clientId)} ·{' '}
                            <span className={classes.nowrap}>{formatDate(i.dueDate)}</span>
                          </Text>
                        </Table.Td>
                        <Table.Td visibleFrom="sm">
                          <Text size="sm">{clientName(i.clientId)}</Text>
                        </Table.Td>
                        <Table.Td className={classes.amount}>
                          <Text size="sm" className={classes.nowrap}>
                            {formatMoney(i.amount)}
                          </Text>
                        </Table.Td>
                        <Table.Td visibleFrom="sm" className={classes.nowrap}>
                          <Text size="sm">{formatDate(i.dueDate)}</Text>
                        </Table.Td>
                        <Table.Td>
                          <Badge color={statusMeta[i.status].color} variant="filled" autoContrast={false}>
                            {statusMeta[i.status].label}
                          </Badge>
                        </Table.Td>
                      </Table.Tr>
                    ))}
                  </Table.Tbody>
                </Table>
              </Paper>
            )}
          </Stack>
        </div>

        <Modal
          opened={formOpen}
          onClose={() => setFormOpen(false)}
          title="New invoice"
          centered
          closeButtonProps={{ 'aria-label': 'Close dialog' }}
        >
          <InvoiceForm onCancel={() => setFormOpen(false)} onSubmit={save} />
        </Modal>
      </AppShell.Main>
    </AppShell>
  )
}
