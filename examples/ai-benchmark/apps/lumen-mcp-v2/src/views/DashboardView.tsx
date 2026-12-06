import {
  Alert,
  Avatar,
  Badge,
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  PageHeader,
  Progress,
  Stat,
  StatDescription
} from '@santi020k/lumen-react'
import { Icon, TriangleExclamationPoint } from '@santi020k/lumen-react/icons'
import { useMemo } from 'react'
import type { Activity, Project } from '../data'
import {
  findMember,
  formatCurrency,
  formatDate,
  formatRelative,
  isOverBudget,
  statusBadgeVariant,
  statusLabel
} from '../model'

interface DashboardViewProps {
  projects: Project[]
  activity: Activity[]
}

export function DashboardView({ projects, activity }: DashboardViewProps) {
  const stats = useMemo(() => {
    const active = projects.filter(project => project.status === 'active').length
    const atRisk = projects.filter(project => project.status === 'at-risk').length
    const averageProgress =
      projects.length === 0
        ? 0
        : Math.round(projects.reduce((sum, project) => sum + project.progress, 0) / projects.length)
    const spent = projects.reduce((sum, project) => sum + project.spent, 0)
    const budget = projects.reduce((sum, project) => sum + project.budget, 0)
    const spentShare = budget === 0 ? 0 : Math.round((spent / budget) * 100)
    return { active, atRisk, averageProgress, spent, budget, spentShare }
  }, [projects])

  const overBudget = projects.filter(isOverBudget)
  const recent = [...activity].sort((a, b) => Date.parse(b.at) - Date.parse(a.at))
  const now = Date.now()

  return (
    <div className="page">
      <PageHeader title="Dashboard" description="Where every project stands today." />

      {overBudget.length > 0 && (
        <Alert variant="warning" className="budget-alert">
          <div className="budget-alert__layout">
            <Icon icon={TriangleExclamationPoint} />
            <div>
              <h2 className="budget-alert__title">
                {overBudget.length === 1
                  ? '1 project is over budget'
                  : `${overBudget.length} projects are over budget`}
              </h2>
              <ul className="budget-alert__list">
                {overBudget.map(project => (
                  <li key={project.id}>
                    <strong>{project.name}</strong>: {formatCurrency(project.spent)} spent of{' '}
                    {formatCurrency(project.budget)} ({formatCurrency(project.spent - project.budget)} over)
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </Alert>
      )}

      <section aria-labelledby="summary-heading" className="stack">
        <h2 id="summary-heading" className="visually-hidden">
          Summary
        </h2>
        <ul className="stat-grid" role="list">
          <li>
            <Stat as="article" label="Active projects" value={String(stats.active)} tone="brand">
              <StatDescription>of {projects.length} total</StatDescription>
            </Stat>
          </li>
          <li>
            <Stat
              as="article"
              label="At-risk projects"
              value={String(stats.atRisk)}
              tone={stats.atRisk > 0 ? 'warning' : 'success'}
            >
              <StatDescription>{stats.atRisk > 0 ? 'Need attention' : 'All on track'}</StatDescription>
            </Stat>
          </li>
          <li>
            <Stat as="article" label="Average progress" value={`${stats.averageProgress}%`}>
              <StatDescription>across all projects</StatDescription>
            </Stat>
          </li>
          <li>
            <Stat
              as="article"
              label="Spent vs budget"
              value={formatCurrency(stats.spent)}
              tone={stats.spent > stats.budget ? 'danger' : 'default'}
            >
              <StatDescription>
                of {formatCurrency(stats.budget)} ({stats.spentShare}%)
              </StatDescription>
            </Stat>
          </li>
        </ul>
      </section>

      <div className="dashboard-columns">
        <Card as="section" aria-labelledby="progress-heading">
          <CardHeader>
            <CardTitle as="h2" id="progress-heading">
              Project progress
            </CardTitle>
          </CardHeader>
          <CardContent>
            {projects.length === 0 ? (
              <p className="muted">No projects yet.</p>
            ) : (
              <ul className="progress-list" role="list">
                {projects.map(project => (
                  <li key={project.id} className="progress-list__item">
                    <div className="progress-list__meta">
                      <span className="progress-list__name" id={`progress-${project.id}`}>
                        {project.name}
                      </span>
                      <Badge variant={statusBadgeVariant(project.status)}>{statusLabel(project.status)}</Badge>
                      <span className="progress-list__value">{project.progress}%</span>
                    </div>
                    <Progress value={project.progress} aria-labelledby={`progress-${project.id}`} />
                    <span className="progress-list__due muted">
                      Due <time dateTime={project.dueDate}>{formatDate(project.dueDate)}</time>
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </CardContent>
        </Card>

        <Card as="section" aria-labelledby="activity-heading">
          <CardHeader>
            <CardTitle as="h2" id="activity-heading">
              Recent activity
            </CardTitle>
          </CardHeader>
          <CardContent>
            <ol className="activity-list" role="list">
              {recent.map(item => {
                const member = findMember(item.memberId)
                return (
                  <li key={item.id} className="activity-list__item">
                    <Avatar fallback={member.initials} aria-hidden="true" />
                    <div className="activity-list__body">
                      <p>
                        <strong>{member.name}</strong> {item.message}
                      </p>
                      <time className="muted" dateTime={item.at} title={new Date(item.at).toLocaleString('en-US')}>
                        {formatRelative(item.at, now)}
                      </time>
                    </div>
                  </li>
                )
              })}
            </ol>
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
