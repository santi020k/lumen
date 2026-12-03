import {
  BarChart,
  Card,
  Icon,
  LineChart,
  Meter,
  SectionHeader,
  Sparkline,
  Stat,
  StatDescription,
  StatGroup,
  StatLabel,
  StatTrend,
  StatValue
} from '@santi020k/lumen-react'

interface KeyMetric {
  /** Size of the change since the previous period, formatted for display, such as "4.2%". */
  change: string
  /** What the change is measured against, such as "vs. last week". */
  comparison: string
  /** Which way the value moved. The trend icon names it, so color is never the only cue. */
  direction: 'down' | 'up'
  label: string
  /** Whether the change is good news (success), bad news (danger or warning), or neither. */
  tone: 'danger' | 'neutral' | 'success' | 'warning'
  /** Recent values in one unit, oldest first. The sparkline draws only their shape. */
  trend: readonly number[]
  /** Accessible text for the sparkline: name the period and what the shape shows. */
  trendLabel: string
  /** Current value, formatted for display. */
  value: string
}

interface Quota {
  label: string
  /** Plan allowance, in `unit`. */
  limit: number
  unit: string
  /** Amount used so far, in `unit`. */
  used: number
}

interface WeeklyCount {
  /** Short axis label, such as "Nov 30". */
  label: string
  /** The week's count. Use null for a week without data: it draws as a gap, never as zero. */
  value: number | null
  /** ISO date of the week's first day. Charts use it as the point's stable identity. */
  week: string
}

interface CategoryCount {
  /** Stable identity of the category; the label can change or be translated. */
  id: string
  label: string
  value: number
}

// Illustrative data. Replace it with your own through the props.
const defaultMetrics: readonly KeyMetric[] = [
  {
    change: '4.2%',
    comparison: 'vs. last week',
    direction: 'up',
    label: 'Active members',
    tone: 'success',
    trend: [1108, 1132, 1150, 1167, 1189, 1205, 1232, 1284],
    trendLabel: 'Active members over 8 weeks, rising from 1,108 to 1,284',
    value: '1,284'
  },
  {
    change: '0.5 days',
    comparison: 'faster than last week',
    direction: 'down',
    label: 'Median cycle time',
    tone: 'success',
    trend: [4.6, 4.4, 4.5, 4.1, 4, 3.8, 3.9, 3.4],
    trendLabel: 'Median cycle time over 8 weeks, falling from 4.6 to 3.4 days',
    value: '3.4 days'
  },
  {
    change: '5',
    comparison: 'more than last week',
    direction: 'up',
    label: 'Overdue tasks',
    tone: 'warning',
    trend: [31, 28, 24, 22, 25, 19, 22, 27],
    trendLabel: 'Overdue tasks over 8 weeks, down from 31 to 19, now back up to 27',
    value: '27'
  }
]

const defaultQuota: Quota = { label: 'Storage', limit: 500, unit: 'GB', used: 412 }

const defaultThroughput: readonly WeeklyCount[] = [
  { label: 'Oct 12', value: 412, week: '2026-10-12' },
  { label: 'Oct 19', value: 438, week: '2026-10-19' },
  { label: 'Oct 26', value: 425, week: '2026-10-26' },
  { label: 'Nov 2', value: 471, week: '2026-11-02' },
  { label: 'Nov 9', value: 502, week: '2026-11-09' },
  { label: 'Nov 16', value: 488, week: '2026-11-16' },
  { label: 'Nov 23', value: 547, week: '2026-11-23' },
  { label: 'Nov 30', value: 583, week: '2026-11-30' }
]

const defaultTeams: readonly CategoryCount[] = [
  { id: 'engineering', label: 'Engineering', value: 214 },
  { id: 'support', label: 'Support', value: 148 },
  { id: 'design', label: 'Design', value: 97 },
  { id: 'marketing', label: 'Marketing', value: 68 },
  { id: 'operations', label: 'Operations', value: 56 }
]

const trendIcon = {
  down: { label: 'Down', name: 'trending-down' },
  up: { label: 'Up', name: 'trending-up' }
} as const

// Use your application's locale. A fixed locale also keeps server and client text identical.
const numberFormat = new Intl.NumberFormat('en-US')

// Neighboring plots share one SVG frame, so their plot areas and baselines line up side by side.
// CSS still scales both to their cards.
const chartFrame = { height: 280, width: 640 }

// BarChart names its focusable plot region from labels.chartData rather than aria-label, so both
// get the same text.
const teamChartLabel = 'Tasks completed this week, by team'

export interface MetricsOverviewProps {
  /** Supporting sentence under the overview title. */
  description?: string
  /** Key metrics, one Stat each, with a sparkline of recent values. */
  metrics?: readonly KeyMetric[]
  /** A usage limit, shown as a Meter at the end of the key metrics. */
  quota?: Quota
  /** Tasks each team completed this week, for the bar chart. */
  teams?: readonly CategoryCount[]
  /** Tasks completed per week, oldest first, for the line chart. */
  throughput?: readonly WeeklyCount[]
  /** Overview title. */
  title?: string
}

/**
 * Key metrics with sparklines and a quota meter, then a weekly trend and a team comparison. Every
 * prop is serializable and the charts take no formatter functions, so a Server Component can
 * render it. Each chart's "View data" disclosure lists every exact value.
 */
export const MetricsOverview = ({
  description = 'This week across the Atlas workspace, with eight weeks of context.',
  metrics = defaultMetrics,
  quota = defaultQuota,
  teams = defaultTeams,
  throughput = defaultThroughput,
  title = 'Workspace metrics'
}: MetricsOverviewProps) => {
  const formatQuota = (amount: number): string => `${numberFormat.format(amount)} ${quota.unit}`

  // Each chart point keeps a stable identity in `x` and short axis text in `xLabel`.
  const throughputSeries = [
    {
      data: throughput.map(({ label, value, week }) => ({ x: week, xLabel: label, y: value })),
      id: 'completed',
      label: 'Tasks completed'
    }
  ]

  const teamSeries = [
    {
      data: teams.map(({ id, label, value }) => ({ x: id, xLabel: label, y: value })),
      id: 'completed',
      label: 'Tasks completed'
    }
  ]

  return (
    <section className="lumen-data-visualization">
      <SectionHeader description={description} title={title} />

      <StatGroup aria-label="Key metrics" className="lumen-data-visualization__metrics" dividers>
        {metrics.map(metric => (
          <Stat key={metric.label}>
            <StatLabel>{metric.label}</StatLabel>
            <StatValue>{metric.value}</StatValue>
            <StatTrend tone={metric.tone}>
              <Icon {...trendIcon[metric.direction]} size="sm" />
              {metric.change}
            </StatTrend>
            <StatDescription>{metric.comparison}</StatDescription>
            <Sparkline
              className="lumen-data-visualization__sparkline"
              label={metric.trendLabel}
              values={metric.trend}
            />
          </Stat>
        ))}
        <Stat>
          <StatLabel>{quota.label}</StatLabel>
          <StatValue>{formatQuota(quota.used)}</StatValue>
          <Meter
            aria-label={`${quota.label} used`}
            max={quota.limit}
            value={quota.used}
            valueLabel={`{value} ${quota.unit} of {max} ${quota.unit}`}
          />
          <StatDescription>
            {`${formatQuota(Math.max(quota.limit - quota.used, 0))} left of ${formatQuota(quota.limit)}`}
          </StatDescription>
        </Stat>
      </StatGroup>

      <div className="lumen-data-visualization__charts">
        <Card>
          <LineChart
            aria-label={`Tasks completed per week, last ${throughput.length} weeks`}
            description={`Tasks completed each week, last ${throughput.length} weeks.`}
            heading="Weekly throughput"
            interactive
            presentation="bare"
            series={throughputSeries}
            {...chartFrame}
          />
        </Card>
        <Card>
          <BarChart
            aria-label={teamChartLabel}
            description="Tasks each team completed this week."
            heading="Completed by team"
            labels={{ chartData: teamChartLabel }}
            presentation="bare"
            series={teamSeries}
            {...chartFrame}
          />
        </Card>
      </div>
    </section>
  )
}
