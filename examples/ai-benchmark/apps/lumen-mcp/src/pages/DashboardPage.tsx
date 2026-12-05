import {
  Alert,
  Avatar,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  Grid,
  Icon,
  PageHeader,
  Progress,
  Stat,
  StatDescription
} from '@santi020k/lumen-react'
import type { Activity, Member, Project } from '../data'
import { formatCompactCurrency, formatCurrency, formatRelativeTime } from '../lib/format'
import type { Density } from '../App'
import { StatusBadge } from '../components/StatusBadge'

interface DashboardPageProps {
  activity: Activity[]
  density: Density
  members: Member[]
  projects: Project[]
}

export function DashboardPage({ activity, density, members, projects }: DashboardPageProps) {
  const memberById = new Map(members.map((member) => [member.id, member]))
  const activeCount = projects.filter((project) => project.status === 'active').length
  const atRiskCount = projects.filter((project) => project.status === 'at-risk').length
  const averageProgress = projects.length
    ? Math.round(projects.reduce((sum, project) => sum + project.progress, 0) / projects.length)
    : 0
  const totalSpent = projects.reduce((sum, project) => sum + project.spent, 0)
  const totalBudget = projects.reduce((sum, project) => sum + project.budget, 0)
  const budgetUsed = totalBudget > 0 ? Math.round((totalSpent / totalBudget) * 100) : 0
  const overBudget = projects.filter((project) => project.spent > project.budget)
  const now = Date.now()
  const cardDensity = density === 'compact' ? 'compact' : 'comfortable'

  return (
    <div className="page">
      <PageHeader
        description="A snapshot of delivery health across every project."
        headingLevel={1}
        title="Dashboard"
      />

      {overBudget.length > 0 && (
        <Alert aria-labelledby="over-budget-title" variant="warning">
          <div className="alert-layout">
            <Icon aria-hidden="true" name="triangle-exclamation-point" />
            <div>
              <h2 className="alert-title" id="over-budget-title">
                {overBudget.length === 1 ? '1 project is over budget' : `${overBudget.length} projects are over budget`}
              </h2>
              <ul className="plain-list alert-list">
                {overBudget.map((project) => (
                  <li key={project.id}>
                    <strong>{project.name}</strong>: spent {formatCurrency(project.spent)} of{' '}
                    {formatCurrency(project.budget)} ({formatCurrency(project.spent - project.budget)} over)
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </Alert>
      )}

      <section aria-label="Key figures">
        <Grid className="stat-grid" columns="auto" gap="group" minItemWidth="13rem">
          <Stat as="article" label="Active projects" value={String(activeCount)}>
            <StatDescription>of {projects.length} projects in total</StatDescription>
          </Stat>
          <Stat
            as="article"
            label="At-risk projects"
            tone={atRiskCount > 0 ? 'warning' : 'default'}
            value={String(atRiskCount)}
          >
            <StatDescription>{atRiskCount > 0 ? 'Need attention this week' : 'Nothing flagged'}</StatDescription>
          </Stat>
          <Stat as="article" label="Average progress" value={`${averageProgress}%`}>
            <StatDescription>Mean completion across projects</StatDescription>
          </Stat>
          <Stat
            as="article"
            label="Spent vs budget"
            tone={totalSpent > totalBudget ? 'danger' : 'default'}
            value={`${formatCompactCurrency(totalSpent)} / ${formatCompactCurrency(totalBudget)}`}
          >
            <StatDescription>
              {budgetUsed}% of {formatCurrency(totalBudget)} used
            </StatDescription>
          </Stat>
        </Grid>
      </section>

      <div className="dashboard-columns">
        <Card as="section" aria-labelledby="progress-title" density={cardDensity}>
          <CardHeader>
            <CardTitle as="h2" id="progress-title">
              Project progress
            </CardTitle>
            <CardDescription>Completion for each project.</CardDescription>
          </CardHeader>
          <CardContent>
            {projects.length === 0 ? (
              <p className="muted-text">No projects yet.</p>
            ) : (
              <ul className="plain-list progress-list">
                {projects.map((project) => (
                  <li className="progress-item" key={project.id}>
                    <div className="progress-item__meta">
                      <span className="progress-item__name" id={`progress-${project.id}`}>
                        {project.name}
                      </span>
                      <StatusBadge status={project.status} />
                      <span className="progress-item__value">{project.progress}%</span>
                    </div>
                    <Progress aria-labelledby={`progress-${project.id}`} max={100} value={project.progress} />
                  </li>
                ))}
              </ul>
            )}
          </CardContent>
        </Card>

        <Card as="section" aria-labelledby="activity-title" density={cardDensity}>
          <CardHeader>
            <CardTitle as="h2" id="activity-title">
              Recent activity
            </CardTitle>
            <CardDescription>Latest updates from the team.</CardDescription>
          </CardHeader>
          <CardContent>
            <ul className="plain-list activity-list">
              {activity.map((item) => {
                const member = memberById.get(item.memberId)
                const name = member?.name ?? 'Someone'
                return (
                  <li className="activity-item" key={item.id}>
                    <Avatar aria-hidden="true" fallback={member?.initials ?? '?'} />
                    <div className="activity-item__body">
                      <p className="activity-item__text">
                        <strong>{name}</strong> {item.message}
                      </p>
                      <time className="activity-item__time" dateTime={item.at}>
                        {formatRelativeTime(item.at, now)}
                      </time>
                    </div>
                  </li>
                )
              })}
            </ul>
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
