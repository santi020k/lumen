import { useMemo, useRef, useState } from 'react'
import { App, Badge, Button, Empty, Flex, Form, Grid, Input, Select, Table, Typography } from 'antd'
import type { TableColumnsType } from 'antd'
import type { Client, Invoice, InvoiceStatus } from '../data'
import { PageHeader } from '../components/PageHeader'
import { SummaryTiles } from '../components/SummaryTiles'
import { InvoiceFormModal, type InvoiceFormValues } from '../components/InvoiceFormModal'
import { STATUS_META, STATUS_OPTIONS, formatCurrency, formatDate, makeId, nextInvoiceNumber, todayIso } from '../utils'

type StatusFilter = InvoiceStatus | 'all'

interface InvoicesProps {
  invoices: Invoice[]
  clients: Client[]
  onCreate: (invoice: Invoice) => void
}

function StatusBadge({ status }: { status: InvoiceStatus }) {
  return <Badge status={STATUS_META[status].badge} text={STATUS_META[status].label} />
}

export function Invoices({ invoices, clients, onCreate }: InvoicesProps) {
  const { message } = App.useApp()
  const screens = Grid.useBreakpoint()
  const isNarrow = screens.md !== true

  const [search, setSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('all')
  const [modalOpen, setModalOpen] = useState(false)
  const newButtonRef = useRef<HTMLButtonElement>(null)

  const clientById = useMemo(() => new Map(clients.map((c) => [c.id, c])), [clients])
  const clientName = (id: string) => clientById.get(id)?.name ?? 'Unknown client'

  const filtersActive = search.trim() !== '' || statusFilter !== 'all'

  const filtered = useMemo(() => {
    const query = search.trim().toLowerCase()
    return invoices.filter((inv) => {
      if (statusFilter !== 'all' && inv.status !== statusFilter) return false
      if (!query) return true
      const client = clientById.get(inv.clientId)
      return [inv.number, client?.name ?? '', client?.email ?? ''].some((text) => text.toLowerCase().includes(query))
    })
  }, [invoices, search, statusFilter, clientById])

  const clearFilters = () => {
    setSearch('')
    setStatusFilter('all')
  }

  const handleSubmit = (values: InvoiceFormValues) => {
    onCreate({
      id: makeId('i'),
      number: nextInvoiceNumber(invoices),
      clientId: values.clientId,
      amount: values.amount,
      issuedOn: todayIso(),
      dueDate: values.dueDate,
      status: values.status
    })
    setModalOpen(false)
    message.success('Invoice created')
  }

  const columns: TableColumnsType<Invoice> = [
    {
      title: 'Invoice',
      dataIndex: 'number',
      key: 'number',
      sorter: (a, b) => a.number.localeCompare(b.number),
      render: (_value, inv) => (
        <Flex vertical gap={2} style={{ minWidth: 0 }}>
          <Typography.Text strong>{inv.number}</Typography.Text>
          {isNarrow && (
            <>
              <Typography.Text>{clientName(inv.clientId)}</Typography.Text>
              <Typography.Text type="secondary">
                Due <time dateTime={inv.dueDate}>{formatDate(inv.dueDate)}</time>
              </Typography.Text>
            </>
          )}
        </Flex>
      )
    },
    {
      title: 'Client',
      dataIndex: 'clientId',
      key: 'client',
      responsive: ['md'],
      sorter: (a, b) => clientName(a.clientId).localeCompare(clientName(b.clientId)),
      render: (_value, inv) => clientName(inv.clientId)
    },
    {
      title: 'Amount',
      dataIndex: 'amount',
      key: 'amount',
      align: 'right',
      sorter: (a, b) => a.amount - b.amount,
      render: (_value, inv) =>
        isNarrow ? (
          <Flex vertical gap={4} align="flex-end">
            <Typography.Text strong>{formatCurrency(inv.amount)}</Typography.Text>
            <StatusBadge status={inv.status} />
          </Flex>
        ) : (
          formatCurrency(inv.amount)
        )
    },
    {
      title: 'Due date',
      dataIndex: 'dueDate',
      key: 'dueDate',
      responsive: ['md'],
      sorter: (a, b) => a.dueDate.localeCompare(b.dueDate),
      render: (_value, inv) => <time dateTime={inv.dueDate}>{formatDate(inv.dueDate)}</time>
    },
    {
      title: 'Status',
      dataIndex: 'status',
      key: 'status',
      responsive: ['md'],
      render: (_value, inv) => <StatusBadge status={inv.status} />
    }
  ]

  const emptyState = (
    <Empty description={filtersActive ? 'No invoices match your search or filter.' : 'No invoices yet.'}>
      {filtersActive ? (
        <Button onClick={clearFilters}>Clear filters</Button>
      ) : (
        <Button type="primary" onClick={() => setModalOpen(true)}>
          New invoice
        </Button>
      )}
    </Empty>
  )

  return (
    <div className="page">
      <PageHeader
        title="Invoices"
        description="Track what you have billed, what is due and what has been paid."
        extra={
          <Button type="primary" ref={newButtonRef} aria-haspopup="dialog" onClick={() => setModalOpen(true)}>
            New invoice
          </Button>
        }
      />

      <SummaryTiles invoices={invoices} />

      <section aria-labelledby="invoices-heading" className="page">
        <h2 id="invoices-heading" className="sr-only">
          All invoices
        </h2>

        <Form layout="vertical" component="div" className="toolbar-form" aria-label="Filters" role="search">
          <Form.Item label="Search" htmlFor="invoice-search" className="toolbar-item toolbar-search">
            <Input
              id="invoice-search"
              type="search"
              placeholder="Invoice number or client"
              value={search}
              allowClear
              onChange={(e) => setSearch(e.target.value)}
            />
          </Form.Item>
          <Form.Item label="Status" htmlFor="invoice-status" className="toolbar-item">
            <Select<StatusFilter>
              id="invoice-status"
              value={statusFilter}
              onChange={setStatusFilter}
              options={[{ value: 'all', label: 'All statuses' }, ...STATUS_OPTIONS]}
            />
          </Form.Item>
        </Form>

        <p className="sr-only" aria-live="polite">
          {filtered.length === 1 ? '1 invoice shown' : `${filtered.length} invoices shown`}
        </p>

        <Table<Invoice>
          rowKey="id"
          columns={columns}
          dataSource={filtered}
          size={isNarrow ? 'small' : 'large'}
          pagination={{ pageSize: 10, hideOnSinglePage: true }}
          locale={{ emptyText: emptyState }}
          showSorterTooltip={false}
        />
      </section>

      <InvoiceFormModal
        open={modalOpen}
        clients={clients}
        onCancel={() => setModalOpen(false)}
        onSubmit={handleSubmit}
        afterClose={() => newButtonRef.current?.focus()}
      />
    </div>
  )
}
