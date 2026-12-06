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
import type { Activity, Member, Project } from '../data'
import {
  formatCurrency,
  formatDateTime,
  formatRelativeTime,
  memberName,
  statusLabel,
  statusTone
} from '../lib/format'

interface DashboardPageProps {
  projects: Project[]
  members: Member[]
  activity: Activity[]
}

export function DashboardPage({ projects, members, activity }: DashboardPageProps) {
  const activeCount = projects.filter(project => project.status === 'active').length
  const atRiskCount = projects.filter(project => project.status === 'at-risk').length
  const averageProgress = projects.length > 0
    ? Math.round(projects.reduce((sum, project) => sum + project.progress, 0) / projects.length)
    : 0
  const totalSpent = projects.reduce((sum, project) => sum + project.spent, 0)
  const totalBudget = projects.reduce((sum, project) => sum + project.budget, 0)
  const spentShare = totalBudget > 0 ? Math.round((totalSpent / totalBudget) * 100) : 0
  const overBudget = projects.filter(project => project.spent > project.budget)
  const recentActivity = [...activity].sort((a, b) => b.at.localeCompare(a.at))
  const now = Date.now()

  return (
    <div className="page">
      <PageHeader
        eyebrow="Overview"
        title="Dashboard"
        description="A snapshot of delivery, budget and team activity across every project."
      />

      {overBudget.length > 0 && (
        <Alert variant="warning" aria-labelledby="over-budget-title">
          <strong id="over-budget-title">
            {overBudget.length === 1 ? '1 project is over budget' : `${overBudget.length} projects are over budget`}
          </strong>
          <ul className="over-budget-list">
            {overBudget.map(project => (
              <li key={project.id}>
                <span className="over-budget-list__name">{project.name}</span>
                {': '}
                {formatCurrency(project.spent)} spent of {formatCurrency(project.budget)}
                {' '}({formatCurrency(project.spent - project.budget)} over)
              </li>
            ))}
          </ul>
        </Alert>
      )}

      <StatGroup aria-label="Portfolio summary" className="stat-row">
          <Stat as="article" tone="brand">
            <StatLabel>Active projects</StatLabel>
            <StatValue>{activeCount}</StatValue>
            <StatDescription>of {projects.length} total projects</StatDescription>
          </Stat>
          <Stat as="article" tone={atRiskCount > 0 ? 'warning' : 'success'}>
            <StatLabel>At-risk projects</StatLabel>
            <StatValue>{atRiskCount}</StatValue>
            <StatDescription>{atRiskCount > 0 ? 'Need attention this week' : 'Everything on track'}</StatDescription>
          </Stat>
          <Stat as="article">
            <StatLabel>Average progress</StatLabel>
            <StatValue>{averageProgress}%</StatValue>
            <StatDescription>Across all projects</StatDescription>
          </Stat>
          <Stat as="article" tone={totalSpent > totalBudget ? 'danger' : 'default'}>
            <StatLabel>Spent vs budget</StatLabel>
            <StatValue>{formatCurrency(totalSpent)}</StatValue>
            <StatDescription>
              of {formatCurrency(totalBudget)} budget ({spentShare}% used)
            </StatDescription>
          </Stat>
      </StatGroup>

      <div className="dashboard-grid">
        <Card as="section" aria-labelledby="progress-title">
          <SectionHeader
            headingLevel={2}
            size="sm"
            title={<span id="progress-title">Project progress</span>}
            count={projects.length}
          />
          {projects.length === 0
            ? <p className="muted">No projects yet.</p>
            : (
              <ul className="progress-list">
                {projects.map(project => (
                  <li key={project.id} className="progress-list__item">
                    <div className="progress-list__meta">
                      <span className="progress-list__name">{project.name}</span>
                      <Badge variant={statusTone(project.status)}>{statusLabel(project.status)}</Badge>
                      <span className="progress-list__value" aria-hidden="true">{project.progress}%</span>
                    </div>
                    <Progress value={project.progress} aria-label={`${project.name} progress`} />
                    <span className="progress-list__owner">{memberName(members, project.ownerId)}</span>
                  </li>
                ))}
              </ul>
            )}
        </Card>

        <Card as="section" aria-labelledby="activity-title">
          <SectionHeader
            headingLevel={2}
            size="sm"
            title={<span id="activity-title">Recent activity</span>}
          />
          <ul className="activity-list">
            {recentActivity.map(item => {
              const member = members.find(entry => entry.id === item.memberId)

              return (
                <li key={item.id} className="activity-list__item">
                  <Avatar fallback={member?.initials ?? '?'} aria-hidden="true" />
                  <div className="activity-list__body">
                    <p className="activity-list__text">
                      <strong>{member?.name ?? 'Someone'}</strong> {item.message}
                    </p>
                    <time className="activity-list__time" dateTime={item.at} title={formatDateTime(item.at)}>
                      {formatRelativeTime(item.at, now)}
                    </time>
                  </div>
                </li>
              )
            })}
          </ul>
        </Card>
      </div>
    </div>
  )
}
