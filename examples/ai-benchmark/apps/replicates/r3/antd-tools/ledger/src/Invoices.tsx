import { useMemo, useRef, useState } from 'react'
import type { Dispatch, SetStateAction } from 'react'
import { App, Badge, Button, Card, Col, Empty, Grid, Input, Row, Select, Statistic, Table, Typography } from 'antd'
import type { TableColumnsType } from 'antd'
import { clients } from './data'
import type { Invoice, InvoiceStatus } from './data'
import { formatDate, formatMoney, statusLabels, statusOptions } from './lib'
import { InvoiceModal } from './InvoiceModal'
import type { InvoiceValues } from './InvoiceModal'

const clientById = new Map(clients.map(c => [c.id, c]))

const badgeStatus: Record<InvoiceStatus, 'default' | 'processing' | 'error' | 'success'> = {
  draft: 'default',
  sent: 'processing',
  paid: 'success',
  overdue: 'error'
}

const sum = (list: Invoice[]) => list.reduce((s, i) => s + i.amount, 0)

export function Invoices({
  invoices,
  setInvoices
}: {
  invoices: Invoice[]
  setInvoices: Dispatch<SetStateAction<Invoice[]>>
}) {
  const { message } = App.useApp()
  const screens = Grid.useBreakpoint()
  const wide = Boolean(screens.md)

  const [search, setSearch] = useState('')
  const [status, setStatus] = useState<InvoiceStatus | undefined>()
  const [modalOpen, setModalOpen] = useState(false)
  const newButton = useRef<HTMLButtonElement | HTMLAnchorElement>(null)

  const filtersActive = search.trim() !== '' || status !== undefined

  const outstanding = sum(invoices.filter(i => i.status === 'sent' || i.status === 'overdue'))
  const overdue = sum(invoices.filter(i => i.status === 'overdue'))
  const paid = sum(invoices.filter(i => i.status === 'paid'))

  const rows = useMemo(() => {
    const q = search.trim().toLowerCase()
    return invoices.filter(i => {
      if (status && i.status !== status) return false
      if (!q) return true
      const client = clientById.get(i.clientId)?.name ?? ''
      return i.number.toLowerCase().includes(q) || client.toLowerCase().includes(q)
    })
  }, [invoices, search, status])

  const clearFilters = () => {
    setSearch('')
    setStatus(undefined)
  }

  const save = (values: InvoiceValues) => {
    setInvoices(prev => {
      const max = prev.reduce((m, i) => Math.max(m, Number(i.number.replace(/\D/g, '')) || 0), 1000)
      const created: Invoice = {
        id: `i${Date.now()}`,
        number: `INV-${max + 1}`,
        issuedOn: new Date().toISOString().slice(0, 10),
        ...values
      }
      return [...prev, created]
    })
    message.success('Invoice created')
    setModalOpen(false)
  }

  const numberColumn: TableColumnsType<Invoice>[number] = {
    title: 'Number',
    dataIndex: 'number',
    key: 'number',
    render: (_: unknown, i) => (
      <div className="cell-stack">
        <Typography.Text strong>{i.number}</Typography.Text>
        {!wide && (
          <Typography.Text type="secondary">
            {clientById.get(i.clientId)?.name ?? 'Unknown client'} · Due {formatDate(i.dueDate)}
          </Typography.Text>
        )}
      </div>
    )
  }

  const amountColumn: TableColumnsType<Invoice>[number] = {
    title: 'Amount',
    dataIndex: 'amount',
    key: 'amount',
    align: 'end',
    render: (n: number) => formatMoney(n)
  }

  const statusColumn: TableColumnsType<Invoice>[number] = {
    title: 'Status',
    dataIndex: 'status',
    key: 'status',
    render: (s: InvoiceStatus) => <Badge status={badgeStatus[s]} text={statusLabels[s]} />
  }

  const columns: TableColumnsType<Invoice> = wide
    ? [
        numberColumn,
        {
          title: 'Client',
          dataIndex: 'clientId',
          key: 'client',
          render: (id: string) => clientById.get(id)?.name ?? 'Unknown client'
        },
        amountColumn,
        {
          title: 'Due date',
          dataIndex: 'dueDate',
          key: 'dueDate',
          render: (d: string) => <time dateTime={d}>{formatDate(d)}</time>
        },
        statusColumn
      ]
    : [numberColumn, amountColumn, statusColumn]

  return (
    <div className="page">
      <div className="toolbar">
        <Typography.Title level={1} style={{ flex: '1 1 auto' }}>
          Invoices
        </Typography.Title>
        <Button ref={newButton} type="primary" onClick={() => setModalOpen(true)}>
          New invoice
        </Button>
      </div>

      <section aria-label="Key figures">
        <Row gutter={[16, 16]}>
          <Col xs={24} sm={8}>
            <Card>
              <Statistic title="Outstanding" value={formatMoney(outstanding)} />
            </Card>
          </Col>
          <Col xs={24} sm={8}>
            <Card>
              <Statistic title="Overdue" value={formatMoney(overdue)} />
            </Card>
          </Col>
          <Col xs={24} sm={8}>
            <Card>
              <Statistic title="Paid" value={formatMoney(paid)} />
            </Card>
          </Col>
        </Row>
      </section>

      <div className="toolbar" role="search" aria-label="Filter invoices">
        <div className="grow">
          <Input
            allowClear
            placeholder="Search by number or client"
            aria-label="Search invoices"
            value={search}
            onChange={e => setSearch(e.target.value)}
          />
        </div>
        <div className="fixed">
          <Select<InvoiceStatus>
            allowClear
            style={{ width: '100%' }}
            placeholder="All statuses"
            aria-label="Filter by status"
            options={statusOptions}
            value={status}
            onChange={v => setStatus(v)}
          />
        </div>
      </div>

      <Table<Invoice>
        rowKey="id"
        columns={columns}
        dataSource={rows}
        pagination={{ pageSize: 8, hideOnSinglePage: true, showSizeChanger: false }}
        locale={{
          emptyText: filtersActive ? (
            <Empty description="No invoices match your filters">
              <Button onClick={clearFilters}>Clear filters</Button>
            </Empty>
          ) : (
            <Empty description="No invoices yet" />
          )
        }}
      />

      <InvoiceModal
        open={modalOpen}
        onCancel={() => setModalOpen(false)}
        onSave={save}
        afterClose={() => newButton.current?.focus()}
      />
    </div>
  )
}
