import {
  Alert,
  Avatar,
  Badge,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  Progress,
  Stat,
  StatDescription,
  StatGroup
} from '@santi020k/lumen-react'
import { Icon, TriangleExclamationPoint } from '@santi020k/lumen-react/icons'
import type { Activity, Member, Project } from '../data'
import {
  findMember,
  formatCurrency,
  formatDate,
  formatRelativeTime,
  isOverBudget,
  statusBadgeVariant,
  statusLabel
} from '../lib'

interface DashboardProps {
  activity: readonly Activity[]
  members: readonly Member[]
  projects: readonly Project[]
}

export const Dashboard = ({ activity, members, projects }: DashboardProps) => {
  const activeCount = projects.filter(project => project.status === 'active').length
  const atRiskCount = projects.filter(project => project.status === 'at-risk').length
  const averageProgress = projects.length
    ? Math.round(projects.reduce((sum, project) => sum + project.progress, 0) / projects.length)
    : 0
  const totalSpent = projects.reduce((sum, project) => sum + project.spent, 0)
  const totalBudget = projects.reduce((sum, project) => sum + project.budget, 0)
  const spentShare = totalBudget > 0 ? Math.round((totalSpent / totalBudget) * 100) : 0
  const overBudget = projects.filter(isOverBudget)
  const now = Date.now()

  return (
    <div className="fn-page">
      <header className="fn-page-header">
        <div>
          <h1 className="fn-page-title">Dashboard</h1>
          <p className="fn-page-subtitle">A snapshot of delivery, budget and team activity.</p>
        </div>
      </header>

      {overBudget.length > 0 ? (
        <Alert variant="warning" className="fn-budget-alert">
          <div className="fn-alert-body">
            <Icon icon={TriangleExclamationPoint} />
            <div>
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
            </div>
          </div>
        </Alert>
      ) : null}

      <section aria-labelledby="summary-heading">
        <h2 id="summary-heading" className="fn-visually-hidden">
          Portfolio summary
        </h2>
        <StatGroup aria-label="Portfolio summary" className="fn-stats">
          <Stat label="Active projects" value={String(activeCount)} tone="brand">
            <StatDescription>of {projects.length} projects in total</StatDescription>
          </Stat>
          <Stat label="At-risk projects" value={String(atRiskCount)} tone={atRiskCount > 0 ? 'warning' : 'success'}>
            <StatDescription>{atRiskCount > 0 ? 'Need attention this week' : 'Nothing flagged'}</StatDescription>
          </Stat>
          <Stat label="Average progress" value={`${averageProgress}%`}>
            <StatDescription>Across all projects</StatDescription>
          </Stat>
          <Stat
            label="Spent vs budget"
            value={formatCurrency(totalSpent)}
            tone={totalSpent > totalBudget ? 'danger' : 'default'}
          >
            <StatDescription>
              of {formatCurrency(totalBudget)} budget ({spentShare}%)
            </StatDescription>
          </Stat>
        </StatGroup>
      </section>

      <div className="fn-dashboard-grid">
        <Card as="section" aria-labelledby="progress-heading">
          <CardHeader>
            <CardTitle as="h2" id="progress-heading">
              Project progress
            </CardTitle>
            <CardDescription>Completion for every project, in due-date order.</CardDescription>
          </CardHeader>
          <CardContent>
            <ul className="fn-progress-list">
              {[...projects]
                .sort((a, b) => a.dueDate.localeCompare(b.dueDate))
                .map(project => {
                  const labelId = `progress-label-${project.id}`

                  return (
                    <li key={project.id} className="fn-progress-item">
                      <div className="fn-progress-meta">
                        <span id={labelId} className="fn-progress-name">
                          {project.name}
                        </span>
                        <span className="fn-progress-side">
                          <Badge variant={statusBadgeVariant(project.status)}>{statusLabel(project.status)}</Badge>
                          <span className="fn-progress-value">{project.progress}%</span>
                        </span>
                      </div>
                      <Progress value={project.progress} max={100} aria-labelledby={labelId} />
                      <span className="fn-muted fn-small">Due {formatDate(project.dueDate)}</span>
                    </li>
                  )
                })}
            </ul>
          </CardContent>
        </Card>

        <Card as="section" aria-labelledby="activity-heading">
          <CardHeader>
            <CardTitle as="h2" id="activity-heading">
              Recent activity
            </CardTitle>
            <CardDescription>Latest updates from the team.</CardDescription>
          </CardHeader>
          <CardContent>
            <ul className="fn-activity-list">
              {[...activity]
                .sort((a, b) => b.at.localeCompare(a.at))
                .map(entry => {
                  const member = findMember(members, entry.memberId)

                  return (
                    <li key={entry.id} className="fn-activity-item">
                      <Avatar aria-hidden="true">{member?.initials ?? '?'}</Avatar>
                      <div className="fn-activity-text">
                        <p>
                          <strong>{member?.name ?? 'Someone'}</strong> {entry.message}
                        </p>
                        <time dateTime={entry.at} className="fn-muted fn-small" title={new Date(entry.at).toLocaleString()}>
                          {formatRelativeTime(entry.at, now)}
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
