import {
  Alert,
  Avatar,
  Badge,
  Card,
  PageHeader,
  Progress,
  SectionHeader,
  Stat,
  StatDescription,
  StatGroup,
  StatLabel,
  StatValue
} from '@santi020k/lumen-react'
import { useMemo } from 'react'
import type { Activity, Project } from '../data'
import {
  findMember,
  formatAbsolute,
  formatCompactCurrency,
  formatCurrency,
  formatRelative,
  isOverBudget,
  statusLabel,
  statusTone
} from '../lib'

interface DashboardProps {
  projects: Project[]
  activity: Activity[]
}

export function Dashboard({ projects, activity }: DashboardProps) {
  const now = Date.now()

  const summary = useMemo(() => {
    const active = projects.filter(project => project.status === 'active').length
    const atRisk = projects.filter(project => project.status === 'at-risk').length
    const averageProgress = projects.length
      ? Math.round(projects.reduce((sum, project) => sum + project.progress, 0) / projects.length)
      : 0
    const spent = projects.reduce((sum, project) => sum + project.spent, 0)
    const budget = projects.reduce((sum, project) => sum + project.budget, 0)

    return { active, atRisk, averageProgress, spent, budget }
  }, [projects])

  const overBudget = projects.filter(isOverBudget)
  const spentShare = summary.budget ? Math.round((summary.spent / summary.budget) * 100) : 0
  const recentActivity = [...activity].sort((a, b) => Date.parse(b.at) - Date.parse(a.at)).slice(0, 8)

  return (
    <div className="fn-page">
      <PageHeader
        eyebrow="Overview"
        title="Dashboard"
        description="Where every project stands today, and what changed recently."
      />

      {overBudget.length > 0 && (
        <Alert variant="warning" className="fn-budget-alert">
          <strong>
            {overBudget.length === 1 ? '1 project is over budget' : `${overBudget.length} projects are over budget`}
          </strong>
          <ul className="fn-budget-alert__list">
            {overBudget.map(project => (
              <li key={project.id}>
                <span className="fn-strong">{project.name}</span>: spent {formatCurrency(project.spent)} of{' '}
                {formatCurrency(project.budget)} ({formatCurrency(project.spent - project.budget)} over)
              </li>
            ))}
          </ul>
        </Alert>
      )}

      <section aria-labelledby="fn-summary-title" className="fn-section">
        <h2 id="fn-summary-title" className="fn-visually-hidden">
          Summary
        </h2>
        <StatGroup aria-label="Portfolio summary" className="fn-stats">
          <Stat as="article" tone="brand">
            <StatLabel>Active projects</StatLabel>
            <StatValue>{summary.active}</StatValue>
            <StatDescription>of {projects.length} total projects</StatDescription>
          </Stat>
          <Stat as="article" tone={summary.atRisk > 0 ? 'warning' : 'default'}>
            <StatLabel>At-risk projects</StatLabel>
            <StatValue>{summary.atRisk}</StatValue>
            <StatDescription>{summary.atRisk > 0 ? 'Need attention this week' : 'Nothing flagged'}</StatDescription>
          </Stat>
          <Stat as="article">
            <StatLabel>Average progress</StatLabel>
            <StatValue>{summary.averageProgress}%</StatValue>
            <StatDescription>Across all projects</StatDescription>
          </Stat>
          <Stat as="article" tone={summary.spent > summary.budget ? 'danger' : 'default'}>
            <StatLabel>Spent vs budget</StatLabel>
            <StatValue>
              {formatCompactCurrency(summary.spent)}
              <span className="fn-stat-of"> / {formatCompactCurrency(summary.budget)}</span>
            </StatValue>
            <StatDescription>
              {spentShare}% of {formatCurrency(summary.budget)} total budget
            </StatDescription>
          </Stat>
        </StatGroup>
      </section>

      <div className="fn-dashboard-grid">
        <Card as="section" aria-labelledby="fn-progress-title" className="fn-panel">
          <SectionHeader
            id="fn-progress-title"
            title="Project progress"
            headingLevel={2}
            size="sm"
            count={projects.length}
          />
          {projects.length === 0 ? (
            <p className="fn-muted">No projects yet.</p>
          ) : (
            <ul className="fn-progress-list">
              {projects.map(project => (
                <li key={project.id} className="fn-progress-item">
                  <div className="fn-progress-item__head">
                    <span className="fn-strong" id={`fn-progress-${project.id}`}>
                      {project.name}
                    </span>
                    <Badge variant={statusTone[project.status]}>{statusLabel(project.status)}</Badge>
                    <span className="fn-progress-item__value">{project.progress}%</span>
                  </div>
                  <Progress value={project.progress} max={100} aria-labelledby={`fn-progress-${project.id}`} />
                </li>
              ))}
            </ul>
          )}
        </Card>

        <Card as="section" aria-labelledby="fn-activity-title" className="fn-panel">
          <SectionHeader id="fn-activity-title" title="Recent activity" headingLevel={2} size="sm" />
          {recentActivity.length === 0 ? (
            <p className="fn-muted">No activity yet.</p>
          ) : (
            <ul className="fn-activity-list">
              {recentActivity.map(entry => {
                const member = findMember(entry.memberId)

                return (
                  <li key={entry.id} className="fn-activity-item">
                    <Avatar fallback={member?.initials ?? '?'} aria-hidden="true" className="fn-activity-item__avatar" />
                    <div className="fn-activity-item__body">
                      <p className="fn-activity-item__text">
                        <span className="fn-strong">{member?.name ?? 'Someone'}</span> {entry.message}
                      </p>
                      <time dateTime={entry.at} title={formatAbsolute(entry.at)} className="fn-muted fn-small">
                        {formatRelative(entry.at, now)}
                      </time>
                    </div>
                  </li>
                )
              })}
            </ul>
          )}
        </Card>
      </div>
    </div>
  )
}
