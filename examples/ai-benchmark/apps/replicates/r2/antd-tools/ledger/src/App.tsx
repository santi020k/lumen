import { useEffect, useMemo, useState } from 'react'
import { App as AntApp, Badge, Button, Card, Col, ConfigProvider, Empty, Flex, Input, Layout, Row, Select, Statistic, Switch, Table, Typography } from 'antd'
import type { TableProps } from 'antd'
import { clients, invoices as seedInvoices } from './data'
import type { Invoice, InvoiceStatus } from './data'
import { STATUS_BADGE, STATUS_LABEL, clientName, formatDate, formatMoney, useMediaQuery } from './lib'
import type { ThemeMode } from './lib'
import { buildTheme } from './theme'
import { InvoiceModal } from './components/InvoiceModal'
import type { InvoiceFormValues } from './components/InvoiceModal'
import './app.css'

type StatusFilter = InvoiceStatus | 'all'

const NEW_BUTTON_ID = 'new-invoice-button'

const statusFilterOptions: { value: StatusFilter; label: string }[] = [
  { value: 'all', label: 'All statuses' },
  ...(Object.keys(STATUS_LABEL) as InvoiceStatus[]).map((value) => ({ value, label: STATUS_LABEL[value] }))
]

export function App() {
  const [mode, setMode] = useState<ThemeMode>('system')
  const systemDark = useMediaQuery('(prefers-color-scheme: dark)')
  const dark = mode === 'system' ? systemDark : mode === 'dark'
  const themeConfig = useMemo(() => buildTheme(dark), [dark])

  return (
    <ConfigProvider theme={themeConfig}>
      <AntApp>
        <Shell dark={dark} setMode={setMode} />
      </AntApp>
    </ConfigProvider>
  )
}

interface ShellProps {
  dark: boolean
  setMode: (mode: ThemeMode) => void
}

function Shell({ dark, setMode }: ShellProps) {
  const { message } = AntApp.useApp()
  const isMobile = useMediaQuery('(max-width: 767px)')

  const [invoices, setInvoices] = useState<Invoice[]>(() => seedInvoices.map((i) => ({ ...i })))
  const [query, setQuery] = useState('')
  const [status, setStatus] = useState<StatusFilter>('all')
  const [dialogOpen, setDialogOpen] = useState(false)

  useEffect(() => {
    document.title = 'Invoices · Ledger'
  }, [])

  const sum = (list: Invoice[]) => list.reduce((total, i) => total + i.amount, 0)
  const outstanding = sum(invoices.filter((i) => i.status === 'sent' || i.status === 'overdue'))
  const overdue = sum(invoices.filter((i) => i.status === 'overdue'))
  const paid = sum(invoices.filter((i) => i.status === 'paid'))

  const filtersActive = query.trim() !== '' || status !== 'all'

  const visible = useMemo(() => {
    const q = query.trim().toLowerCase()
    return invoices
      .filter((i) => {
        if (status !== 'all' && i.status !== status) return false
        if (!q) return true
        return [i.number, clientName(clients, i.clientId)].some((text) => text.toLowerCase().includes(q))
      })
      .sort((a, b) => a.dueDate.localeCompare(b.dueDate))
  }, [invoices, query, status])

  const clearFilters = () => {
    setQuery('')
    setStatus('all')
  }

  const submit = (values: InvoiceFormValues) => {
    const next = invoices.reduce((max, i) => Math.max(max, Number(i.number.replace(/\D/g, '')) || 0), 1000) + 1
    const created: Invoice = {
      id: `i${Date.now()}`,
      number: `INV-${next}`,
      clientId: values.clientId,
      amount: values.amount,
      issuedOn: new Date().toISOString().slice(0, 10),
      dueDate: values.dueDate.format('YYYY-MM-DD'),
      status: values.status
    }
    setInvoices((list) => [created, ...list])
    setDialogOpen(false)
    void message.success('Invoice created')
  }

  const columns: TableProps<Invoice>['columns'] = [
    {
      title: 'Number',
      dataIndex: 'number',
      key: 'number',
      render: (_: string, i) => (
        <Flex vertical>
          <Typography.Text strong>{i.number}</Typography.Text>
          {isMobile && (
            <>
              <Typography.Text type="secondary" className="break">{clientName(clients, i.clientId)}</Typography.Text>
              <Typography.Text type="secondary">
                Due <time dateTime={i.dueDate}>{formatDate(i.dueDate)}</time>
              </Typography.Text>
            </>
          )}
        </Flex>
      )
    },
    {
      title: 'Client',
      key: 'client',
      responsive: ['md'],
      render: (_: unknown, i) => <span className="break">{clientName(clients, i.clientId)}</span>
    },
    {
      title: 'Amount',
      dataIndex: 'amount',
      key: 'amount',
      align: 'right',
      render: (value: number) => formatMoney(value)
    },
    {
      title: 'Due date',
      dataIndex: 'dueDate',
      key: 'dueDate',
      responsive: ['md'],
      render: (value: string) => <time dateTime={value}>{formatDate(value)}</time>
    },
    {
      title: 'Status',
      dataIndex: 'status',
      key: 'status',
      render: (value: InvoiceStatus) => <Badge status={STATUS_BADGE[value]} text={STATUS_LABEL[value]} />
    }
  ]

  return (
    <Layout className="shell">
      <a className="skip-link" href="#main">Skip to main content</a>
      <Layout.Header className="shell-header">
        <Typography.Text strong className="brand" style={{ fontSize: 20 }}>
          Ledger
        </Typography.Text>
        <div className="header-actions">
          <Typography.Text id="theme-toggle-label" className="theme-label">Dark theme</Typography.Text>
          <Switch
            aria-labelledby="theme-toggle-label"
            checked={dark}
            onChange={(checked) => setMode(checked ? 'dark' : 'light')}
          />
        </div>
      </Layout.Header>

      <Layout.Content id="main" tabIndex={-1} style={{ padding: isMobile ? 16 : 24, outline: 'none' }}>
        <main className="page">
          <Flex vertical gap="large">
            <Flex justify="space-between" align="center" gap="middle" wrap>
              <Typography.Title level={1} style={{ margin: 0 }}>
                Invoices
              </Typography.Title>
              <Button id={NEW_BUTTON_ID} type="primary" onClick={() => setDialogOpen(true)}>
                New invoice
              </Button>
            </Flex>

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

            <div className="toolbar" role="search" aria-label="Filter invoices" style={{ gap: 12 }}>
              <div className="toolbar-search">
                <label className="visually-hidden" htmlFor="invoice-search">Search invoices</label>
                <Input
                  id="invoice-search"
                  allowClear
                  placeholder="Search by number or client"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                />
              </div>
              <div className="toolbar-select">
                <label className="visually-hidden" htmlFor="status-filter">Filter by status</label>
                <Select
                  id="status-filter"
                  style={{ width: '100%' }}
                  value={status}
                  options={statusFilterOptions}
                  onChange={(value: StatusFilter) => setStatus(value)}
                />
              </div>
            </div>

            <Typography.Text type="secondary" role="status">
              Showing {visible.length} of {invoices.length} invoices
            </Typography.Text>

            <Table<Invoice>
              rowKey="id"
              columns={columns}
              dataSource={visible}
              pagination={false}
              locale={{
                emptyText: (
                  <Empty description={filtersActive ? 'No invoices match your filters' : 'There are no invoices yet'}>
                    {filtersActive && <Button onClick={clearFilters}>Clear filters</Button>}
                  </Empty>
                )
              }}
            />
          </Flex>
        </main>
      </Layout.Content>

      <InvoiceModal
        open={dialogOpen}
        onCancel={() => setDialogOpen(false)}
        onSubmit={submit}
        afterClose={() => window.setTimeout(() => document.getElementById(NEW_BUTTON_ID)?.focus(), 0)}
      />
    </Layout>
  )
}
