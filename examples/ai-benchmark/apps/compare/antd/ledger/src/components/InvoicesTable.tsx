import { useMemo, useRef, useState } from 'react'
import { Button, Card, Empty, Flex, Grid, Input, Select, Table, Typography } from 'antd'
import type { InputRef, TableColumnsType } from 'antd'
import type { Client, Invoice, InvoiceStatus } from '../data'
import { StatusBadge } from './common'
import { SearchIcon } from './Icons'
import { formatCurrency, formatDate, pluralize, STATUS_OPTIONS } from '../lib/format'

type StatusFilter = InvoiceStatus | 'all'

interface InvoicesTableProps {
  invoices: Invoice[]
  clients: Client[]
  onCreate: () => void
}

const byDueDate = (a: Invoice, b: Invoice) => a.dueDate.localeCompare(b.dueDate)
const byAmount = (a: Invoice, b: Invoice) => a.amount - b.amount

const DueDate = ({ iso }: { iso: string }) => <time dateTime={iso}>{formatDate(iso)}</time>

export function InvoicesTable({ invoices, clients, onCreate }: InvoicesTableProps) {
  const screens = Grid.useBreakpoint()
  // Below 768px the five-column table gets cramped, so rows switch to a stacked summary.
  const isNarrow = screens.md === false

  const [search, setSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('all')
  const searchRef = useRef<InputRef>(null)

  const clientName = useMemo(() => {
    const names = new Map(clients.map((client) => [client.id, client.name]))
    return (id: string) => names.get(id) ?? 'Unknown client'
  }, [clients])

  const visibleInvoices = useMemo(() => {
    const query = search.trim().toLowerCase()
    return invoices.filter((invoice) => {
      if (statusFilter !== 'all' && invoice.status !== statusFilter) return false
      if (!query) return true
      return `${invoice.number} ${clientName(invoice.clientId)}`.toLowerCase().includes(query)
    })
  }, [invoices, search, statusFilter, clientName])

  const hasFilters = search.trim() !== '' || statusFilter !== 'all'

  const clearFilters = () => {
    setSearch('')
    setStatusFilter('all')
    searchRef.current?.focus()
  }

  const wideColumns: TableColumnsType<Invoice> = [
    {
      key: 'number',
      title: 'Number',
      dataIndex: 'number',
      width: 130,
      render: (_value, invoice) => <Typography.Text strong>{invoice.number}</Typography.Text>
    },
    {
      key: 'client',
      title: 'Client',
      dataIndex: 'clientId',
      render: (_value, invoice) => <Typography.Text ellipsis>{clientName(invoice.clientId)}</Typography.Text>
    },
    {
      key: 'amount',
      title: 'Amount',
      dataIndex: 'amount',
      width: 150,
      align: 'right',
      sorter: byAmount,
      sortDirections: ['descend', 'ascend'],
      showSorterTooltip: false,
      render: (_value, invoice) => <span className="lg-num">{formatCurrency(invoice.amount)}</span>
    },
    {
      key: 'dueDate',
      title: 'Due date',
      dataIndex: 'dueDate',
      width: 150,
      sorter: byDueDate,
      sortDirections: ['ascend', 'descend'],
      showSorterTooltip: false,
      render: (_value, invoice) => <DueDate iso={invoice.dueDate} />
    },
    {
      key: 'status',
      title: 'Status',
      dataIndex: 'status',
      width: 130,
      render: (_value, invoice) => <StatusBadge status={invoice.status} />
    }
  ]

  const narrowColumns: TableColumnsType<Invoice> = [
    {
      key: 'invoice',
      title: 'Invoice',
      render: (_value, invoice) => (
        <Flex vertical gap={2} className="lg-min-0">
          <Typography.Text strong>{invoice.number}</Typography.Text>
          <Typography.Text ellipsis>{clientName(invoice.clientId)}</Typography.Text>
          <Typography.Text type="secondary">
            Due <DueDate iso={invoice.dueDate} />
          </Typography.Text>
        </Flex>
      )
    },
    {
      key: 'amount',
      title: 'Amount',
      width: 128,
      align: 'right',
      render: (_value, invoice) => (
        <Flex vertical gap={2} align="flex-end">
          <span className="lg-num">{formatCurrency(invoice.amount)}</span>
          <StatusBadge status={invoice.status} />
        </Flex>
      )
    }
  ]

  const emptyState = hasFilters ? (
    <Empty description="No invoices match your search or status filter.">
      <Button onClick={clearFilters}>Clear filters</Button>
    </Empty>
  ) : (
    <Empty description="No invoices yet.">
      <Button type="primary" onClick={onCreate}>
        Create an invoice
      </Button>
    </Empty>
  )

  return (
    <section aria-labelledby="invoices-heading" className="lg-section">
      <Card
        title={
          <Typography.Title level={2} id="invoices-heading" className="lg-flush">
            All invoices
          </Typography.Title>
        }
      >
        <search className="lg-toolbar" aria-label="Filter invoices">
          <Input
            ref={searchRef}
            className="lg-toolbar-search"
            aria-label="Search invoices"
            placeholder="Search by number or client"
            prefix={<SearchIcon />}
            allowClear
            value={search}
            onChange={(event) => setSearch(event.target.value)}
          />
          <Select<StatusFilter>
            className="lg-toolbar-select"
            aria-label="Filter by status"
            value={statusFilter}
            onChange={setStatusFilter}
            options={[{ value: 'all', label: 'All statuses' }, ...STATUS_OPTIONS]}
          />
        </search>

        <Typography.Paragraph type="secondary" className="lg-result-count" role="status">
          Showing {visibleInvoices.length} of {pluralize(invoices.length, 'invoice')}
        </Typography.Paragraph>

        <Table<Invoice>
          rowKey="id"
          tableLayout="fixed"
          columns={isNarrow ? narrowColumns : wideColumns}
          dataSource={visibleInvoices}
          pagination={{ pageSize: 10, hideOnSinglePage: true }}
          locale={{ emptyText: emptyState }}
          caption={<span className="lg-visually-hidden">Invoices</span>}
        />
      </Card>
    </section>
  )
}
