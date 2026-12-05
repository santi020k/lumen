import { useMemo, useRef, useState } from 'react'
import { App as AntApp, Badge, Button, Card, Empty, Input, Select, Statistic, Table, Typography } from 'antd'
import type { TableColumnsType } from 'antd'
import { clients, type Invoice, type InvoiceStatus } from './data'
import { formatDate, formatMoney, isStatus, statusLabels, statusOptions } from './lib'
import { InvoiceFormModal, type InvoiceFormValues } from './InvoiceFormModal'

const { Title, Text } = Typography

type StatusFilter = InvoiceStatus | 'all'

const NEW_BUTTON_ID = 'new-invoice-button'

const badgeStatus: Record<InvoiceStatus, 'default' | 'processing' | 'error' | 'success'> = {
  draft: 'default',
  sent: 'processing',
  paid: 'success',
  overdue: 'error'
}

const clientName = (id: string): string => clients.find((c) => c.id === id)?.name ?? 'Unknown client'

interface Props {
  invoices: Invoice[]
  setInvoices: (updater: (prev: Invoice[]) => Invoice[]) => void
}

export function Invoices({ invoices, setInvoices }: Props) {
  const { message } = AntApp.useApp()
  const [search, setSearch] = useState('')
  const [status, setStatus] = useState<StatusFilter>('all')
  const [formOpen, setFormOpen] = useState(false)
  const nextNumber = useRef(Math.max(...invoices.map((i) => Number(i.number.replace(/\D/g, ''))), 1000) + 1)

  const filtersActive = search.trim() !== '' || status !== 'all'

  const sum = (pred: (i: Invoice) => boolean): number =>
    invoices.filter(pred).reduce((total, i) => total + i.amount, 0)
  const outstanding = sum((i) => i.status === 'sent' || i.status === 'overdue')
  const overdue = sum((i) => i.status === 'overdue')
  const paid = sum((i) => i.status === 'paid')

  const rows = useMemo(() => {
    const q = search.trim().toLowerCase()
    return invoices
      .filter((i) => status === 'all' || i.status === status)
      .filter((i) => q === '' || i.number.toLowerCase().includes(q) || clientName(i.clientId).toLowerCase().includes(q))
  }, [invoices, search, status])

  const clearFilters = (): void => {
    setSearch('')
    setStatus('all')
  }

  const submit = (values: InvoiceFormValues): void => {
    const created: Invoice = {
      id: `i${Date.now()}`,
      number: `INV-${nextNumber.current}`,
      clientId: values.clientId,
      amount: values.amount,
      issuedOn: new Date().toISOString().slice(0, 10),
      dueDate: values.dueDate,
      status: values.status
    }
    nextNumber.current += 1
    setInvoices((prev) => [created, ...prev])
    message.success('Invoice created')
    setFormOpen(false)
  }

  const columns: TableColumnsType<Invoice> = [
    { title: 'Number', dataIndex: 'number', key: 'number', render: (n: string) => <Text strong>{n}</Text> },
    { title: 'Client', key: 'client', render: (_: unknown, i) => clientName(i.clientId) },
    {
      title: 'Amount',
      dataIndex: 'amount',
      key: 'amount',
      align: 'right',
      render: (n: number) => formatMoney(n)
    },
    {
      title: 'Due date',
      dataIndex: 'dueDate',
      key: 'dueDate',
      responsive: ['sm'],
      render: (d: string) => <time dateTime={d}>{formatDate(d)}</time>
    },
    {
      title: 'Status',
      dataIndex: 'status',
      key: 'status',
      render: (s: InvoiceStatus) => <Badge status={badgeStatus[s]} text={statusLabels[s]} />
    }
  ]

  return (
    <div className="page">
      <div className="toolbar">
        <Title level={1} className="page-title">Invoices</Title>
        <Button id={NEW_BUTTON_ID} type="primary" className="end" onClick={() => setFormOpen(true)}>
          New invoice
        </Button>
      </div>

      <section className="stat-grid" aria-label="Summary">
        <Card><Statistic title="Outstanding" value={formatMoney(outstanding)} /></Card>
        <Card><Statistic title="Overdue" value={formatMoney(overdue)} /></Card>
        <Card><Statistic title="Paid" value={formatMoney(paid)} /></Card>
      </section>

      <div className="toolbar" role="search" aria-label="Filter invoices">
        <Input
          className="grow"
          allowClear
          placeholder="Search by number or client"
          aria-label="Search invoices"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
        <Select
          className="fixed"
          aria-label="Filter by status"
          value={status}
          onChange={(v: string) => setStatus(v === 'all' || isStatus(v) ? v : 'all')}
          options={[{ value: 'all', label: 'All statuses' }, ...statusOptions]}
        />
      </div>

      <div className="table-wrap">
        <Table<Invoice>
          rowKey="id"
          columns={columns}
          dataSource={rows}
          pagination={false}
          locale={{
            emptyText: (
              <Empty description={filtersActive ? 'No invoices match your filters' : 'No invoices yet'}>
                {filtersActive && <Button onClick={clearFilters}>Clear filters</Button>}
              </Empty>
            )
          }}
        />
      </div>

      <InvoiceFormModal
        open={formOpen}
        onCancel={() => setFormOpen(false)}
        onSubmit={submit}
        afterClose={() => document.getElementById(NEW_BUTTON_ID)?.focus()}
      />
    </div>
  )
}
