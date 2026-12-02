import './lumen-template.css'

import {
  Avatar,
  Badge,
  BarChart,
  Button,
  ButtonLink,
  Card,
  DataTable,
  type DataTableCell,
  type DataTableColumn,
  type DataTableRow,
  Eyebrow,
  Icon,
  Link,
  PieChart,
  Progress,
  SectionHeader,
  Sidebar,
  Stat,
  StatDescription,
  StatGroup,
  StatLabel,
  StatTrend,
  StatValue
} from '@santi020k/lumen-react'

const summary = [
  { change: '7.4%', label: 'Orders', trend: 'up', value: '1,284' },
  { change: '$6.20', label: 'Average order', trend: 'up', value: '$72.31' },
  { change: '0.4 pts', label: 'Return rate', trend: 'down', value: '2.1%' }
] as const

const trendIcon = {
  down: { label: 'Down', name: 'trending-down' },
  up: { label: 'Up', name: 'trending-up' }
} as const

// Compact axis labels keep the weekly chart readable; each datum label keeps the exact amount.
const compactCurrency = new Intl.NumberFormat('en-US', {
  currency: 'USD',
  maximumFractionDigits: 1,
  minimumFractionDigits: 0,
  notation: 'compact',
  style: 'currency'
})
const exactCurrency = new Intl.NumberFormat('en-US', { currency: 'USD', style: 'currency' })
const formatSales = (value: number): string => compactCurrency.format(value)

const dailySales = [
  { x: 'Mon', y: 11200 },
  { x: 'Tue', y: 13800 },
  { x: 'Wed', y: 12600 },
  { x: 'Thu', y: 15400 },
  { x: 'Fri', y: 16800 },
  { x: 'Sat', y: 14100 },
  { x: 'Sun', y: 8940 }
]

const sales = [
  {
    data: dailySales.map(day => ({ ...day, label: exactCurrency.format(day.y) })),
    id: 'sales',
    label: 'Sales',
    tone: 'brand' as const
  }
]

const sources = {
  data: [
    { x: 'Online store', y: 812 },
    { x: 'Marketplace', y: 286 },
    { x: 'Point of sale', y: 186 }
  ],
  id: 'orders',
  label: 'Orders'
}

const inventorySignals = [
  { detail: 'below safety stock', icon: 'package', value: '3 products' },
  { detail: 'arriving this week', icon: 'truck', value: '8 transfers' },
  { detail: 'inventory accuracy', icon: 'circle-check', value: '94%' }
] as const

const orders: DataTableRow[] = [
  {
    assignee: 'Maya Chen',
    customer: 'Nora Singh',
    id: '#10482',
    items: '2 items',
    status: 'Completed',
    total: '$148.00'
  },
  { assignee: 'Jon Bell', customer: 'Theo Martin', id: '#10481', items: '1 item', status: 'Pending', total: '$84.50' },
  {
    assignee: 'Maya Chen',
    customer: 'Amina Bello',
    id: '#10480',
    items: '4 items',
    status: 'At risk',
    total: '$312.20'
  },
  {
    assignee: 'Nora Singh',
    customer: 'Luca Reed',
    id: '#10479',
    items: '3 items',
    status: 'Completed',
    total: '$226.40'
  }
]

const statusVariant = (status: string) => {
  if (status === 'Completed') return 'success'

  if (status === 'At risk') return 'destructive'

  return 'warning'
}

const initials = (name: string): string =>
  name
    .split(' ')
    .map(part => part.charAt(0))
    .join('')

const text = (cell: DataTableCell): string => (typeof cell === 'string' ? cell : '')

const Person = ({ name }: { name: string }) => (
  <span className="lumen-template__person">
    <Avatar aria-hidden="true" fallback={initials(name)} />
    {name}
  </span>
)

const RowActions = ({ name }: { name: string }) => (
  <Button aria-label={`Open actions for ${name}`} size="icon" variant="ghost">
    <Icon decorative name="ellipsis" />
  </Button>
)

const orderColumns: DataTableColumn[] = [
  {
    key: 'customer',
    label: 'Customer',
    render: (cell, row) => (
      <span className="lumen-template__record">
        <strong>{text(cell)}</strong>
        <small>
          {text(row.id)} · {text(row.items)}
        </small>
      </span>
    ),
    wide: true
  },
  { key: 'assignee', label: 'Assignee', render: cell => <Person name={text(cell)} /> },
  { key: 'status', label: 'Status', render: cell => <Badge variant={statusVariant(text(cell))}>{text(cell)}</Badge> },
  { key: 'total', label: 'Order total' },
  { key: 'actions', label: 'Actions', render: (_cell, row) => <RowActions name={text(row.customer)} /> }
]

export const CommerceDashboardTemplate = () => (
  <div className="lumen-template lumen-template__shell">
    <Sidebar className="lumen-template__sidebar">
      <strong>Mercury Commerce</strong>
      <nav aria-label="Commerce">
        <Link aria-current="page" href="#overview">
          Overview
        </Link>
        <Link href="#orders">Orders</Link>
        <Link href="#inventory">Inventory</Link>
      </nav>
    </Sidebar>
    <main className="lumen-template__main" id="overview">
      <header className="lumen-template__header">
        <div>
          <Eyebrow>Store overview</Eyebrow>
          <h1>Your store, in focus.</h1>
          <p>Sales, fulfillment, and inventory risk.</p>
        </div>
        <ButtonLink href="#orders">Review orders</ButtonLink>
      </header>

      <div className="lumen-template__grid lumen-template__grid--weighted">
        <Card aria-label="Sales this week" as="section" className="lumen-template__region" variant="muted">
          <SectionHeader title="Gross sales this week" />
          <Stat variant="bare">
            <StatValue>$92,840</StatValue>
            <StatTrend tone="success">
              <Icon label="Up" name="trending-up" size="sm" />
              18.6%
            </StatTrend>
            <StatDescription>vs. last week</StatDescription>
          </Stat>
          <BarChart
            description="Daily gross sales for the current week."
            formatValue={formatSales}
            heading="Daily sales"
            presentation="bare"
            series={sales}
          />
          <StatGroup aria-label="Store summary">
            {summary.map(metric => (
              <Stat key={metric.label} variant="bare">
                <StatLabel>{metric.label}</StatLabel>
                <StatValue>{metric.value}</StatValue>
                <StatTrend tone="success">
                  <Icon {...trendIcon[metric.trend]} size="sm" />
                  {metric.change}
                </StatTrend>
              </Stat>
            ))}
          </StatGroup>
        </Card>

        <div className="lumen-template__region">
          <PieChart
            centerLabel="orders"
            centerValue="1,284"
            description="Order volume grouped by sales channel."
            heading="Order sources"
            series={sources}
          />
          <Card aria-label="Fulfillment" as="section" className="lumen-template__region">
            <SectionHeader
              actions={
                <ButtonLink href="#orders" variant="ghost">
                  Review queue
                </ButtonLink>
              }
              description="Today’s packing and shipping queue."
              title="Fulfillment"
            />
            <Stat variant="bare">
              <StatLabel>Orders ready to ship</StatLabel>
              <StatValue>42 of 58</StatValue>
              <Progress aria-label="42 of 58 orders ready to ship" max={58} value={42} />
              <StatDescription>16 orders remain before the 4:00 PM pickup.</StatDescription>
            </Stat>
          </Card>
        </div>
      </div>

      <section className="lumen-template__region" id="inventory">
        <SectionHeader description="Items that need a purchasing decision." title="Inventory signals" />
        <ul className="lumen-template__signals">
          {inventorySignals.map(signal => (
            <li key={signal.value}>
              <Card className="lumen-template__signal" density="compact" variant="muted">
                <Icon decorative name={signal.icon} />
                <span>
                  <strong>{signal.value}</strong> {signal.detail}
                </span>
              </Card>
            </li>
          ))}
        </ul>
      </section>

      <section className="lumen-template__region" id="orders">
        <SectionHeader
          count={orders.length}
          description="Orders placed across every active channel."
          title="Recent orders"
        />
        <DataTable
          aria-label="Recent orders"
          className="lumen-template__numeric-column"
          columns={orderColumns}
          getRowLabel={row => text(row.customer)}
          layout="records"
          role="region"
          rows={orders}
          tabIndex={0}
        />
      </section>
    </main>
  </div>
)
