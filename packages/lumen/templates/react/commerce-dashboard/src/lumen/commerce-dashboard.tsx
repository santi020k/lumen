import './lumen-template.css'

import {
  Badge,
  BarChart,
  ButtonLink,
  Card,
  Link,
  PieChart,
  Progress,
  Sidebar,
  Stat,
  Table
} from '@santi020k/lumen-react'

const sales = [
  {
    data: [
      { x: 'Mon', y: 11200 },
      { x: 'Tue', y: 13800 },
      { x: 'Wed', y: 12600 },
      { x: 'Thu', y: 15400 },
      { x: 'Fri', y: 16800 }
    ],
    id: 'sales',
    label: 'Sales',
    tone: 'brand' as const
  }
]

const sources = {
  data: [
    { x: 'Online', y: 812 },
    { x: 'Marketplace', y: 286 },
    { x: 'POS', y: 186 }
  ],
  id: 'orders',
  label: 'Orders'
}

export const CommerceDashboardTemplate = () => (
  <div className="lumen-template lumen-template__shell lumen-template--product">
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
          <p className="lumen-template__eyebrow">Store overview</p>
          <h1>Your store, in focus.</h1>
          <p>Sales, fulfillment, and inventory risk.</p>
        </div>
        <ButtonLink href="#orders">Review orders</ButtonLink>
      </header>
      <section
        className="lumen-template__metrics"
        aria-label="Commerce metrics"
      >
        <Card
          variant="muted"
          className="lumen-template__metric lumen-template__metric--featured"
        >
          <Stat variant="bare" label="Gross sales" value="$92,840" />
          <Badge variant="success">+18.6%</Badge>
        </Card>
        <Card variant="unstyled" className="lumen-template__metric">
          <Stat variant="bare" label="Orders" value="1,284" />
          <Badge variant="success">+7.4%</Badge>
        </Card>
        <Card variant="unstyled" className="lumen-template__metric">
          <Stat variant="bare" label="Average order" value="$72.31" />
          <Badge variant="success">+$6.20</Badge>
        </Card>
        <Card variant="unstyled" className="lumen-template__metric">
          <Stat variant="bare" label="Return rate" value="2.1%" />
          <Badge variant="success">-0.4%</Badge>
        </Card>
      </section>
      <section className="lumen-template__grid">
        <BarChart heading="Sales this week" series={sales} />
        <PieChart
          centerLabel="orders"
          centerValue="1,284"
          heading="Order sources"
          series={sources}
        />
      </section>
      <section className="lumen-template__grid" id="inventory">
        <Card variant="unstyled" className="lumen-template__panel">
          <h2>Fulfillment</h2>
          <Stat variant="bare" label="Orders ready" value="42" />
          <Progress
            aria-label="42 of 58 orders fulfilled"
            max={58}
            value={42}
          />
        </Card>
        <Card variant="unstyled" className="lumen-template__panel">
          <h2>Inventory signals</h2>
          <ul className="lumen-template__list">
            <li>3 products below safety stock</li>
            <li>8 transfers arriving this week</li>
            <li>94% inventory accuracy</li>
          </ul>
        </Card>
      </section>
      <Card variant="unstyled" className="lumen-template__panel" id="orders">
        <div className="lumen-template__section-header">
          <h2>Recent orders</h2>
          <Badge variant="secondary">Latest updates</Badge>
        </div>
        <Table className="lumen-template__table">
          <table>
            <thead>
              <tr>
                <th>Order</th>
                <th>Customer</th>
                <th>Status</th>
                <th>Total</th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <td>#10482</td>
                <td>Nora Singh</td>
                <td>
                  <Badge variant="success">Completed</Badge>
                </td>
                <td>$148.00</td>
              </tr>
              <tr>
                <td>#10481</td>
                <td>Theo Martin</td>
                <td>
                  <Badge variant="warning">Pending</Badge>
                </td>
                <td>$84.50</td>
              </tr>
            </tbody>
          </table>
        </Table>
      </Card>
    </main>
  </div>
)
