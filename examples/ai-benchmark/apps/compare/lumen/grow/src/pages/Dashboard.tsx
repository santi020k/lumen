import {
  Alert,
  Avatar,
  Badge,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  Item,
  Progress,
  Stat,
  StatDescription,
  StatGroup,
  StatLabel,
  StatValue
} from '@santi020k/lumen-react'
import type { Activity, Member, Project } from '../data'
import {
  formatCompactCurrency,
  formatCurrency,
  formatDateTime,
  formatRelativeTime,
  statusBadgeVariant,
  statusLabel
} from '../lib/format'
import { useDensity } from '../lib/preferences'

interface DashboardProps {
  activity: Activity[]
  members: Member[]
  projects: Project[]
}

export function Dashboard({ activity, members, projects }: DashboardProps) {
  const density = useDensity()
  const activeCount = projects.filter(project => project.status === 'active').length
  const atRiskCount = projects.filter(project => project.status === 'at-risk').length
  const averageProgress = projects.length
    ? Math.round(projects.reduce((sum, project) => sum + project.progress, 0) / projects.length)
    : 0
  const totalSpent = projects.reduce((sum, project) => sum + project.spent, 0)
  const totalBudget = projects.reduce((sum, project) => sum + project.budget, 0)
  const budgetUsed = totalBudget > 0 ? Math.round((totalSpent / totalBudget) * 100) : 0
  const overBudget = projects.filter(project => project.spent > project.budget)
  const memberById = new Map(members.map(member => [member.id, member]))
  const now = Date.now()

  return (
    <div className="fn-page">
      <header className="fn-page-header">
        <h1 className="fn-page-title">Dashboard</h1>
        <p className="fn-page-lede">Delivery, budget and team activity across every project.</p>
      </header>

      {overBudget.length > 0 && (
        <Alert variant="warning">
          <strong>
            {overBudget.length === 1 ? '1 project is over budget' : `${overBudget.length} projects are over budget`}
          </strong>
          <ul className="fn-alert-list">
            {overBudget.map(project => (
              <li key={project.id}>
                {project.name}: {formatCurrency(project.spent)} spent of {formatCurrency(project.budget)} (
                {formatCurrency(project.spent - project.budget)} over)
              </li>
            ))}
          </ul>
        </Alert>
      )}

      <section aria-label="Summary" className="fn-section">
        <StatGroup className="fn-stats">
          <Stat as="article">
            <StatLabel>Active projects</StatLabel>
            <StatValue>{activeCount}</StatValue>
            <StatDescription>of {projects.length} projects in total</StatDescription>
          </Stat>
          <Stat as="article" tone={atRiskCount > 0 ? 'warning' : 'default'}>
            <StatLabel>At-risk projects</StatLabel>
            <StatValue>{atRiskCount}</StatValue>
            <StatDescription>{atRiskCount > 0 ? 'Need attention this week' : 'Nothing flagged'}</StatDescription>
          </Stat>
          <Stat as="article">
            <StatLabel>Average progress</StatLabel>
            <StatValue>{averageProgress}%</StatValue>
            <StatDescription>Across all projects</StatDescription>
          </Stat>
          <Stat as="article" tone={totalSpent > totalBudget ? 'danger' : 'default'}>
            <StatLabel>Spent vs budget</StatLabel>
            <StatValue>
              {formatCompactCurrency(totalSpent)} / {formatCompactCurrency(totalBudget)}
            </StatValue>
            <StatDescription>{budgetUsed}% of total budget used</StatDescription>
          </Stat>
        </StatGroup>
      </section>

      <div className="fn-dashboard-grid">
        <Card aria-labelledby="progress-heading" as="section" density={density}>
          <CardHeader>
            <CardTitle as="h2" id="progress-heading">
              Project progress
            </CardTitle>
            <CardDescription>Completion for each project.</CardDescription>
          </CardHeader>
          <CardContent>
            {projects.length === 0 ? (
              <p>No projects yet.</p>
            ) : (
              <ul className="fn-progress-list">
                {projects.map(project => (
                  <li className="fn-progress-item" key={project.id}>
                    <div className="fn-progress-item__row">
                      <span className="fn-progress-item__name" id={`progress-${project.id}`}>
                        {project.name}
                      </span>
                      <span className="fn-progress-item__meta">
                        <Badge variant={statusBadgeVariant(project.status)}>{statusLabel(project.status)}</Badge>
                        <span className="fn-tabular">{project.progress}%</span>
                      </span>
                    </div>
                    <Progress aria-labelledby={`progress-${project.id}`} value={project.progress} />
                  </li>
                ))}
              </ul>
            )}
          </CardContent>
        </Card>

        <Card aria-labelledby="activity-heading" as="section" density={density}>
          <CardHeader>
            <CardTitle as="h2" id="activity-heading">
              Recent activity
            </CardTitle>
            <CardDescription>What the team changed lately.</CardDescription>
          </CardHeader>
          <CardContent>
            <ul className="fn-activity-list">
              {activity.map(entry => {
                const member = memberById.get(entry.memberId)

                return (
                  <Item as="li" className="fn-activity-item" key={entry.id}>
                    <Avatar aria-hidden="true" fallback={member?.initials ?? '?'} />
                    <div className="fn-activity-item__body">
                      <p className="fn-activity-item__text">
                        <strong>{member?.name ?? 'Someone'}</strong> {entry.message}
                      </p>
                      <time className="fn-activity-item__time" dateTime={entry.at} title={formatDateTime(entry.at)}>
                        {formatRelativeTime(entry.at, now)}
                      </time>
                    </div>
                  </Item>
                )
              })}
            </ul>
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
