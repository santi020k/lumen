import './lumen-template.css'

import { lumenButtonPresets as buttons } from '@santi020k/lumen-core'
import {
  Avatar,
  Badge,
  BarChart,
  Button,
  DataTable,
  type DataTableCell,
  type DataTableColumn,
  type DataTableRow,
  DatePicker,
  DateRangePicker,
  Eyebrow,
  Field,
  FilterBar,
  Icon,
  Label,
  LineChart,
  Link,
  SectionHeader,
  Select,
  Sidebar,
  Sparkline,
  Stat,
  StatDescription,
  StatGroup,
  StatLabel,
  StatTrend,
  StatValue
} from '@santi020k/lumen-react'

type Tone = 'danger' | 'neutral' | 'success' | 'warning'

interface Metric {
  change: string
  comparison: string
  label: string
  points: readonly number[]
  tone: Tone
  trend: 'down' | 'up'
  value: string
}

const metrics: readonly Metric[] = [
  {
    change: '12.4%',
    comparison: 'vs. May',
    label: 'Monthly revenue',
    points: [31, 33, 32, 38, 41, 46, 52],
    tone: 'success',
    trend: 'up',
    value: '$184,320'
  },
  {
    change: '8.2%',
    comparison: 'vs. May',
    label: 'Active accounts',
    points: [40, 42, 45, 44, 49, 53, 57],
    tone: 'success',
    trend: 'up',
    value: '12,480'
  },
  {
    change: '1.6 pts',
    comparison: 'lower than May',
    label: 'Customer churn',
    points: [26, 25, 24, 22, 23, 20, 18],
    tone: 'success',
    trend: 'down',
    value: '2.8%'
  },
  {
    change: '3.1 pts',
    comparison: 'vs. May',
    label: 'Net retention',
    points: [44, 45, 43, 47, 49, 50, 54],
    tone: 'success',
    trend: 'up',
    value: '116%'
  }
]

const trendIcon = {
  down: { label: 'Down', name: 'trending-down' },
  up: { label: 'Up', name: 'trending-up' }
} as const

// Compact axis labels stay readable at every chart width; each datum label keeps the exact value.
const compactCurrency = new Intl.NumberFormat('en-US', {
  currency: 'USD',
  maximumFractionDigits: 1,
  minimumFractionDigits: 0,
  notation: 'compact',
  style: 'currency'
})
const exactCurrency = new Intl.NumberFormat('en-US', {
  currency: 'USD',
  maximumFractionDigits: 0,
  minimumFractionDigits: 0,
  style: 'currency'
})
const compactCount = new Intl.NumberFormat('en-US', { maximumFractionDigits: 1, notation: 'compact' })
const exactCount = new Intl.NumberFormat('en-US')
const formatCurrency = (value: number): string => compactCurrency.format(value)
const formatCount = (value: number): string => compactCount.format(value)

const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun']
const revenueByMonth = [118_000, 126_000, 132_000, 148_000, 162_000, 184_320]
const targetByMonth = [102_000, 110_000, 117_000, 123_000, 139_000, 151_000]

const toMonthlySeries = (values: readonly number[]) =>
  months.map((x, index) => {
    const y = values[index] ?? 0

    return { label: exactCurrency.format(y), x, y }
  })

const revenue = [
  { data: toMonthlySeries(revenueByMonth), id: 'revenue', label: 'Revenue', tone: 'brand' as const },
  { data: toMonthlySeries(targetByMonth), id: 'target', label: 'Target', tone: 'neutral' as const }
]

const channelVolumes = [
  { converted: 810, name: 'Organic', visitors: 4820 },
  { converted: 620, name: 'Referral', visitors: 3180 },
  { converted: 540, name: 'Paid', visitors: 2640 },
  { converted: 320, name: 'Social', visitors: 1840 }
]

const channels = [
  {
    data: channelVolumes.map(channel => ({
      label: exactCount.format(channel.visitors),
      x: channel.name,
      y: channel.visitors
    })),
    id: 'visitors',
    label: 'Visitors',
    tone: 'brand' as const
  },
  {
    data: channelVolumes.map(channel => ({
      label: exactCount.format(channel.converted),
      x: channel.name,
      y: channel.converted
    })),
    id: 'converted',
    label: 'Converted',
    tone: 'success' as const
  }
]

const comparisonOptions = [
  { label: 'Previous period', value: 'previous-period' },
  { label: 'Previous year', value: 'previous-year' },
  { label: 'No comparison', value: 'none' }
]

const segmentOptions = [
  { label: 'All segments', value: 'all' },
  { label: 'Enterprise', value: 'enterprise' },
  { label: 'Growth', value: 'growth' },
  { label: 'Scale', value: 'scale' }
]

const accounts: DataTableRow[] = [
  {
    annualValue: '$18,400',
    health: 'Healthy',
    id: 'AC-2048',
    name: 'Northstar Labs',
    owner: 'Amina Bello',
    plan: 'Enterprise'
  },
  { annualValue: '$8,250', health: 'Trial', id: 'AC-1982', name: 'Common Ground', owner: 'Jon Bell', plan: 'Growth' },
  {
    annualValue: '$14,780',
    health: 'At risk',
    id: 'AC-1894',
    name: 'Arc & Field',
    owner: 'Maya Chen',
    plan: 'Enterprise'
  },
  { annualValue: '$11,960', health: 'Healthy', id: 'AC-1771', name: 'Beacon Works', owner: 'Nora Singh', plan: 'Scale' }
]

const healthVariant = (health: string) => {
  if (health === 'Healthy') return 'success'

  if (health === 'At risk') return 'destructive'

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
  <Button aria-label={`Open actions for ${name}`} {...buttons.icon}>
    <Icon decorative name="ellipsis" />
  </Button>
)

const accountColumns: DataTableColumn[] = [
  {
    key: 'name',
    label: 'Account',
    record: 'title',
    render: (cell, row) => (
      <>
        {text(cell)}
        <span className="ui-table__meta">
          {text(row.id)} · {text(row.plan)}
        </span>
      </>
    )
  },
  { key: 'owner', label: 'Owner', render: cell => <Person name={text(cell)} /> },
  { key: 'health', label: 'Health', render: cell => <Badge variant={healthVariant(text(cell))}>{text(cell)}</Badge> },
  { key: 'annualValue', label: 'Annual value', numeric: true, record: 'trailing' },
  { key: 'actions', label: 'Actions', record: 'actions', render: (_cell, row) => <RowActions name={text(row.name)} /> }
]

export const AnalyticsDashboardTemplate = () => (
  <div className="lumen-template lumen-template__shell">
    <Sidebar className="lumen-template__sidebar">
      <strong>Pulse Analytics</strong>
      <nav aria-label="Analytics">
        <Link aria-current="page" href="#overview">
          Overview
        </Link>
        <Link href="#acquisition">Acquisition</Link>
        <Link href="#accounts">Accounts</Link>
      </nav>
    </Sidebar>
    <main className="lumen-template__main" id="overview">
      <header className="lumen-template__header">
        <div>
          <Eyebrow>Jun 1–30, 2026</Eyebrow>
          <h1>Growth overview</h1>
          <p>Revenue, retention, and the accounts that need attention.</p>
        </div>
        <Button>
          <Icon decorative name="download" size="sm" />
          Export report
        </Button>
      </header>

      <FilterBar label="Report filters" resultLabel="12,480 accounts in range">
        <DateRangePicker aria-label="Reporting period" role="group">
          <Field>
            <Label htmlFor="analytics-start-date" id="analytics-start-label">
              Start date
            </Label>
            <DatePicker
              aria-labelledby="analytics-start-label"
              defaultValue="2026-06-01"
              id="analytics-start-date"
              name="start"
            />
          </Field>
          <Field>
            <Label htmlFor="analytics-end-date" id="analytics-end-label">
              End date
            </Label>
            <DatePicker
              aria-labelledby="analytics-end-label"
              defaultValue="2026-06-30"
              id="analytics-end-date"
              name="end"
            />
          </Field>
        </DateRangePicker>
        <Field>
          <Label htmlFor="analytics-comparison">Compare to</Label>
          <Select
            defaultValue="previous-period"
            id="analytics-comparison"
            name="comparison"
            options={comparisonOptions}
          />
        </Field>
        <Field>
          <Label htmlFor="analytics-segment">Segment</Label>
          <Select defaultValue="all" id="analytics-segment" name="segment" options={segmentOptions} />
        </Field>
      </FilterBar>

      <StatGroup aria-label="Key metrics" className="lumen-template__summary" dividers>
        {metrics.map(metric => (
          <Stat key={metric.label}>
            <StatLabel>{metric.label}</StatLabel>
            <StatValue>{metric.value}</StatValue>
            <StatTrend tone={metric.tone}>
              <Icon {...trendIcon[metric.trend]} size="sm" />
              {metric.change}
            </StatTrend>
            <StatDescription>{metric.comparison}</StatDescription>
            <Sparkline label={`${metric.label} over the last seven weeks`} values={metric.points} />
          </Stat>
        ))}
      </StatGroup>

      <section aria-label="Acquisition" className="lumen-template__grid" id="acquisition">
        <LineChart
          area
          description="Monthly recurring revenue compared with the operating target."
          formatValue={formatCurrency}
          heading="Revenue trajectory"
          series={revenue}
        />
        <BarChart
          description="Visitors and converted accounts by acquisition source."
          formatValue={formatCount}
          heading="Channel performance"
          series={channels}
        />
      </section>

      <section className="lumen-template__region" id="accounts">
        <SectionHeader
          actions={<Button variant="ghost">View all accounts</Button>}
          count={accounts.length}
          description="Expansion opportunities and accounts showing a change in health."
          title="Accounts to watch"
        />
        <DataTable
          aria-label="Accounts to watch"
          columns={accountColumns}
          getRowLabel={row => text(row.name)}
          layout="records"
          role="region"
          rows={accounts}
          tabIndex={0}
        />
      </section>
    </main>
  </div>
)
