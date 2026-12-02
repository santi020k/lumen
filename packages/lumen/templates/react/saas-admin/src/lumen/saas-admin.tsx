import './lumen-template.css'

import {
  Alert,
  Avatar,
  Badge,
  Button,
  Card,
  DataTable,
  type DataTableCell,
  type DataTableColumn,
  type DataTableRow,
  Eyebrow,
  Icon,
  Item,
  Link,
  Meter,
  SearchField,
  SectionHeader,
  Sidebar,
  Stat,
  StatDescription,
  StatGroup,
  StatLabel,
  StatTrend,
  StatValue
} from '@santi020k/lumen-react'

interface Metric {
  change: string
  comparison: string
  label: string
  tone: 'danger' | 'neutral' | 'success' | 'warning'
  trend?: 'down' | 'up'
  value: string
}

const metrics: readonly Metric[] = [
  {
    change: '24',
    comparison: 'joined this month',
    label: 'Workspace members',
    tone: 'success',
    trend: 'up',
    value: '248'
  },
  { change: '4 pts', comparison: 'vs. May', label: 'Seat activation', tone: 'success', trend: 'up', value: '91%' },
  { change: '3 pending', comparison: 'due July 12', label: 'Access reviews', tone: 'warning', value: '8' },
  { change: 'Healthy', comparison: 'last 30 days', label: 'Service availability', tone: 'success', value: '99.99%' }
]

const trendIcon = {
  down: { label: 'Down', name: 'trending-down' },
  up: { label: 'Up', name: 'trending-up' }
} as const

const securityControls = [
  { icon: 'key-round', label: 'Single sign-on', status: 'Enforced', variant: 'success' },
  { icon: 'globe', label: 'Domain verification', status: 'Verified', variant: 'success' },
  { icon: 'shield-check', label: 'Two-factor authentication', status: 'Required', variant: 'success' },
  { icon: 'refresh-cw', label: 'Recovery codes', status: '3 to rotate', variant: 'warning' }
] as const

const members: DataTableRow[] = [
  {
    id: 'USR-482',
    manager: 'Nora Singh',
    name: 'Amina Bello',
    role: 'Admin',
    status: 'Active',
    team: 'Product design'
  },
  { id: 'USR-417', manager: 'Maya Chen', name: 'Jon Bell', role: 'Member', status: 'Active', team: 'Engineering' },
  {
    id: 'USR-394',
    manager: 'Amina Bello',
    name: 'Theo Martin',
    role: 'Member',
    status: 'Pending',
    team: 'Customer success'
  },
  { id: 'USR-365', manager: 'Maya Chen', name: 'Nora Singh', role: 'Billing', status: 'Active', team: 'Finance' }
]

const initials = (name: string): string =>
  name
    .split(' ')
    .map(part => part.charAt(0))
    .join('')

const statusVariant = (status: string) => (status === 'Active' ? 'success' : 'warning')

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

const memberColumns: DataTableColumn[] = [
  {
    key: 'name',
    label: 'Member',
    render: (cell, row) => (
      <span className="lumen-template__record">
        <strong>{text(cell)}</strong>
        <small>
          {text(row.id)} · {text(row.team)}
        </small>
      </span>
    ),
    wide: true
  },
  { key: 'manager', label: 'Manager', render: cell => <Person name={text(cell)} /> },
  { key: 'status', label: 'Status', render: cell => <Badge variant={statusVariant(text(cell))}>{text(cell)}</Badge> },
  { key: 'role', label: 'Role' },
  { key: 'actions', label: 'Actions', render: (_cell, row) => <RowActions name={text(row.name)} /> }
]

export const SaasAdminTemplate = () => (
  <div className="lumen-template lumen-template__shell">
    <Sidebar className="lumen-template__sidebar">
      <strong>Orbit Admin</strong>
      <nav aria-label="Administration">
        <Link aria-current="page" href="#overview">
          Overview
        </Link>
        <Link href="#members">Members</Link>
        <Link href="#billing">Billing</Link>
      </nav>
    </Sidebar>
    <main className="lumen-template__main" id="overview">
      <header className="lumen-template__header">
        <div>
          <Eyebrow>Workspace administration</Eyebrow>
          <h1>Good morning, Maya</h1>
          <p>Access, billing, and operational health.</p>
        </div>
        <Button>
          <Icon decorative name="user-round-plus" size="sm" />
          Invite members
        </Button>
      </header>

      <Alert>
        <Icon decorative name="shield-check" />
        <strong>Quarterly access review is ready.</strong>
        <span>Confirm eight elevated roles before July 12.</span>
        <Button size="sm" variant="secondary">
          Start review
        </Button>
      </Alert>

      <StatGroup aria-label="Workspace metrics" className="lumen-template__summary" dividers>
        {metrics.map(metric => (
          <Stat key={metric.label}>
            <StatLabel>{metric.label}</StatLabel>
            <StatValue>{metric.value}</StatValue>
            <StatTrend tone={metric.tone}>
              {metric.trend && <Icon {...trendIcon[metric.trend]} size="sm" />}
              {metric.change}
            </StatTrend>
            <StatDescription>{metric.comparison}</StatDescription>
          </Stat>
        ))}
      </StatGroup>

      <div className="lumen-template__grid" id="billing">
        <Card as="section" className="lumen-template__region" variant="muted">
          <SectionHeader
            actions={
              <Button size="sm" variant="ghost">
                Manage plan
              </Button>
            }
            description="Enterprise plan · renews September 1"
            title="Plan utilization"
          />
          <Stat variant="bare">
            <StatLabel>Seats used</StatLabel>
            <StatValue>248 of 300</StatValue>
            <Meter aria-label="Seats used" max={300} value={248} />
            <StatDescription>52 seats available · 83% utilized</StatDescription>
          </Stat>
        </Card>
        <section className="lumen-template__region">
          <SectionHeader description="Recommended controls for this workspace." title="Security posture" />
          <ul className="lumen-template__list">
            {securityControls.map(control => (
              <li key={control.label}>
                <Item>
                  <Icon decorative name={control.icon} />
                  <span className="lumen-template__list-text">{control.label}</span>
                  <Badge variant={control.variant}>{control.status}</Badge>
                </Item>
              </li>
            ))}
          </ul>
        </section>
      </div>

      <section className="lumen-template__region" id="members">
        <SectionHeader
          actions={<SearchField aria-label="Search members" name="member-search" placeholder="Search members" />}
          description="Access and role changes from the last 30 days."
          title="Recently active members"
        />
        <DataTable
          aria-label="Recently active members"
          columns={memberColumns}
          getRowLabel={row => text(row.name)}
          layout="records"
          role="region"
          rows={members}
          tabIndex={0}
        />
      </section>
    </main>
  </div>
)
