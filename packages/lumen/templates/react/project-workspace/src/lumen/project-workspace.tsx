import './lumen-template.css'

import {
  Avatar,
  Badge,
  Button,
  ButtonLink,
  Card,
  DataTable,
  type DataTableCell,
  type DataTableColumn,
  type DataTableRow,
  Eyebrow,
  Icon,
  Item,
  Link,
  Progress,
  SectionHeader,
  Sidebar,
  Stat,
  StatDescription,
  StatGroup,
  StatLabel,
  StatTrend,
  StatValue,
  Timeline,
  TimelineItem
} from '@santi020k/lumen-react'

interface Metric {
  change: string
  comparison?: string
  label: string
  tone: 'danger' | 'neutral' | 'success' | 'warning'
  trend?: 'down' | 'up'
  value: string
}

const metrics: readonly Metric[] = [
  { change: '6 due soon', label: 'Open tasks', tone: 'neutral', value: '42' },
  { change: '4', comparison: 'this month', label: 'Milestones reached', tone: 'success', trend: 'up', value: '18' },
  { change: '2 need help', label: 'At-risk projects', tone: 'danger', value: '2' },
  {
    change: '6.4%',
    comparison: 'vs. last sprint',
    label: 'Delivery velocity',
    tone: 'success',
    trend: 'up',
    value: '46 pts'
  }
]

const trendIcon = {
  down: { label: 'Down', name: 'trending-down' },
  up: { label: 'Up', name: 'trending-up' }
} as const

const workstreams = [
  { due: 'Due July 8', label: 'Mobile checkout', lead: 'Amina Bello', value: 72 },
  { due: 'Due July 12', label: 'Billing migration', lead: 'Jon Bell', value: 54 },
  { due: 'Due July 22', label: 'Research repository', lead: 'Maya Chen', value: 81 }
] as const

const activity = [
  {
    datetime: '2026-06-30T09:42',
    icon: 'circle-check',
    time: '18 minutes ago',
    title: 'Amina completed checkout validation'
  },
  {
    datetime: '2026-06-30T09:00',
    icon: 'message-square',
    time: '1 hour ago',
    title: 'Jon left feedback on billing retries'
  },
  {
    datetime: '2026-06-29T16:20',
    icon: 'git-pull-request',
    time: 'Yesterday',
    title: 'Nora moved design tokens to review'
  },
  { datetime: '2026-06-28T11:05', icon: 'rocket', time: 'June 28', title: 'Design tokens v2 shipped to production' }
] as const

const projects: DataTableRow[] = [
  {
    detail: 'Due Jul 8',
    id: 'PRJ-028',
    lead: 'Amina Bello',
    name: 'Mobile checkout',
    progress: '72%',
    status: 'Active'
  },
  {
    detail: 'Due Jul 12',
    id: 'PRJ-024',
    lead: 'Jon Bell',
    name: 'Billing migration',
    progress: '54%',
    status: 'At risk'
  },
  {
    detail: 'Due Jul 22',
    id: 'PRJ-019',
    lead: 'Maya Chen',
    name: 'Research repository',
    progress: '81%',
    status: 'Active'
  },
  {
    detail: 'Shipped Jun 28',
    id: 'PRJ-017',
    lead: 'Nora Singh',
    name: 'Design tokens v2',
    progress: '100%',
    status: 'Completed'
  }
]

const statusVariant = (status: string) => (status === 'At risk' ? 'destructive' : 'success')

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

const projectColumns: DataTableColumn[] = [
  {
    key: 'name',
    label: 'Project',
    render: (cell, row) => (
      <span className="lumen-template__record">
        <strong>{text(cell)}</strong>
        <small>
          {text(row.id)} · {text(row.detail)}
        </small>
      </span>
    ),
    wide: true
  },
  { key: 'lead', label: 'Lead', render: cell => <Person name={text(cell)} /> },
  { key: 'status', label: 'Status', render: cell => <Badge variant={statusVariant(text(cell))}>{text(cell)}</Badge> },
  { key: 'progress', label: 'Progress' },
  { key: 'actions', label: 'Actions', render: (_cell, row) => <RowActions name={text(row.name)} /> }
]

export const ProjectWorkspaceTemplate = () => (
  <div className="lumen-template lumen-template__shell">
    <Sidebar className="lumen-template__sidebar">
      <strong>Relay Projects</strong>
      <nav aria-label="Projects">
        <Link aria-current="page" href="#overview">
          Overview
        </Link>
        <Link href="#projects">Projects</Link>
        <Link href="#activity">Activity</Link>
      </nav>
    </Sidebar>
    <main className="lumen-template__main" id="overview">
      <header className="lumen-template__header">
        <div>
          <Eyebrow>Team delivery</Eyebrow>
          <h1>Team workspace</h1>
          <p>Priorities, delivery health, and next decisions.</p>
        </div>
        <ButtonLink href="#projects">Review priorities</ButtonLink>
      </header>

      <Card
        aria-labelledby="workspace-focus"
        as="section"
        className="lumen-template__focus"
        density="spacious"
        variant="muted"
      >
        <div>
          <Eyebrow>This week’s focus</Eyebrow>
          <h2 id="workspace-focus">Make room for the next milestone.</h2>
          <p>Mobile checkout is nearly ready. Resolve the billing retry decision to keep the team moving.</p>
          <ButtonLink href="#workstreams" variant="secondary">
            Explore workstreams
          </ButtonLink>
        </div>
        <Stat className="lumen-template__focus-stat" variant="bare">
          <StatLabel>Mobile checkout</StatLabel>
          <StatValue>72%</StatValue>
          <Progress aria-label="Mobile checkout is 72% complete" value={72} />
          <StatDescription>Next milestone · July 8</StatDescription>
        </Stat>
      </Card>

      <StatGroup aria-label="Delivery summary" className="lumen-template__summary" dividers>
        {metrics.map(metric => (
          <Stat key={metric.label}>
            <StatLabel>{metric.label}</StatLabel>
            <StatValue>{metric.value}</StatValue>
            <StatTrend tone={metric.tone}>
              {metric.trend && <Icon {...trendIcon[metric.trend]} size="sm" />}
              {metric.change}
            </StatTrend>
            {metric.comparison && <StatDescription>{metric.comparison}</StatDescription>}
          </Stat>
        ))}
      </StatGroup>

      <div className="lumen-template__grid lumen-template__grid--weighted">
        <section className="lumen-template__region" id="workstreams">
          <SectionHeader
            actions={
              <ButtonLink href="#projects" variant="ghost">
                View priorities
              </ButtonLink>
            }
            description="Delivery progress across priority projects."
            title="Active workstreams"
          />
          <ul className="lumen-template__list">
            {workstreams.map(workstream => (
              <li key={workstream.label}>
                <Item>
                  <Avatar aria-hidden="true" fallback={initials(workstream.lead)} />
                  <span className="lumen-template__list-text">
                    <strong>{workstream.label}</strong>
                    <small>
                      {workstream.lead} · {workstream.due}
                    </small>
                  </span>
                  <Badge variant={workstream.value < 60 ? 'warning' : 'secondary'}>{workstream.value}%</Badge>
                </Item>
                <Progress
                  aria-label={`${workstream.label} is ${workstream.value}% complete`}
                  value={workstream.value}
                />
              </li>
            ))}
          </ul>
        </section>

        <Card as="section" className="lumen-template__region" id="activity">
          <SectionHeader
            actions={
              <Button size="sm" variant="ghost">
                View all
              </Button>
            }
            description="Changes from your closest collaborators."
            title="Recent activity"
          />
          <Timeline className="lumen-template__timeline">
            {activity.map(event => (
              <TimelineItem dot={<Icon decorative name={event.icon} size="sm" />} key={event.datetime}>
                <strong>{event.title}</strong>
                <time dateTime={event.datetime}>{event.time}</time>
              </TimelineItem>
            ))}
          </Timeline>
        </Card>
      </div>

      <section className="lumen-template__region" id="projects">
        <SectionHeader
          count={projects.length}
          description="The work most likely to affect this quarter’s commitments."
          title="Priority projects"
        />
        <DataTable
          aria-label="Priority projects"
          className="lumen-template__numeric-column"
          columns={projectColumns}
          getRowLabel={row => text(row.name)}
          layout="records"
          role="region"
          rows={projects}
          tabIndex={0}
        />
      </section>
    </main>
  </div>
)
