import { Alert, Avatar, Badge, Card, Progress, Stat, StatDescription, StatLabel, StatValue } from '@santi020k/lumen-react'
import type { Activity, Member, Project } from '../data'
import { formatCurrency, formatRelative, memberById, statusBadge, statusLabel } from '../lib'

interface DashboardProps {
  projects: readonly Project[]
  members: readonly Member[]
  activity: readonly Activity[]
}

export function Dashboard({ projects, members, activity }: DashboardProps) {
  const active = projects.filter(project => project.status === 'active').length
  const atRisk = projects.filter(project => project.status === 'at-risk').length
  const averageProgress = projects.length
    ? Math.round(projects.reduce((sum, project) => sum + project.progress, 0) / projects.length)
    : 0
  const totalSpent = projects.reduce((sum, project) => sum + project.spent, 0)
  const totalBudget = projects.reduce((sum, project) => sum + project.budget, 0)
  const spentShare = totalBudget ? Math.round((totalSpent / totalBudget) * 100) : 0
  const overBudget = projects.filter(project => project.spent > project.budget)
  const recent = [...activity].sort((a, b) => b.at.localeCompare(a.at))

  return (
    <div className="page">
      <header className="page-header">
        <h1 className="page-title">Dashboard</h1>
        <p className="page-lede">Portfolio health across {projects.length} projects.</p>
      </header>

      {overBudget.length > 0 && (
        <Alert variant="warning" className="budget-alert">
          <strong>
            {overBudget.length === 1 ? '1 project is over budget' : `${overBudget.length} projects are over budget`}
          </strong>
          <ul className="budget-alert__list">
            {overBudget.map(project => (
              <li key={project.id}>
                {project.name}: {formatCurrency(project.spent)} spent of {formatCurrency(project.budget)} (
                {formatCurrency(project.spent - project.budget)} over)
              </li>
            ))}
          </ul>
        </Alert>
      )}

      <section aria-labelledby="summary-heading">
        <h2 id="summary-heading" className="visually-hidden">
          Summary
        </h2>
        <ul className="stat-grid">
          <li>
            <Stat as="article" className="stat-tile">
              <StatLabel>Active projects</StatLabel>
              <StatValue>{active}</StatValue>
              <StatDescription>In progress right now</StatDescription>
            </Stat>
          </li>
          <li>
            <Stat as="article" className="stat-tile" tone={atRisk > 0 ? 'warning' : 'default'}>
              <StatLabel>At-risk projects</StatLabel>
              <StatValue>{atRisk}</StatValue>
              <StatDescription>{atRisk > 0 ? 'Need attention' : 'All on track'}</StatDescription>
            </Stat>
          </li>
          <li>
            <Stat as="article" className="stat-tile">
              <StatLabel>Average progress</StatLabel>
              <StatValue>{averageProgress}%</StatValue>
              <StatDescription>Across all projects</StatDescription>
            </Stat>
          </li>
          <li>
            <Stat as="article" className="stat-tile" tone={totalSpent > totalBudget ? 'danger' : 'default'}>
              <StatLabel>Spent vs budget</StatLabel>
              <StatValue>{formatCurrency(totalSpent)}</StatValue>
              <StatDescription>
                of {formatCurrency(totalBudget)} ({spentShare}%)
              </StatDescription>
            </Stat>
          </li>
        </ul>
      </section>

      <div className="dashboard-columns">
        <Card as="section" aria-labelledby="progress-heading" className="panel">
          <h2 id="progress-heading" className="panel-title">
            Project progress
          </h2>
          <ul className="progress-list">
            {projects.map(project => (
              <li key={project.id} className="progress-item">
                <div className="progress-item__meta">
                  <span className="progress-item__name" id={`progress-${project.id}`}>
                    {project.name}
                  </span>
                  <Badge variant={statusBadge[project.status]}>{statusLabel(project.status)}</Badge>
                  <span className="progress-item__value">{project.progress}%</span>
                </div>
                <Progress value={project.progress} aria-labelledby={`progress-${project.id}`} />
              </li>
            ))}
          </ul>
        </Card>

        <Card as="section" aria-labelledby="activity-heading" className="panel">
          <h2 id="activity-heading" className="panel-title">
            Recent activity
          </h2>
          <ul className="activity-list">
            {recent.map(item => {
              const member = memberById(members, item.memberId)
              const name = member?.name ?? 'Unknown member'
              return (
                <li key={item.id} className="activity-item">
                  <Avatar aria-hidden="true">{member?.initials ?? '?'}</Avatar>
                  <div className="activity-item__body">
                    <p className="activity-item__text">
                      <strong>{name}</strong> {item.message}
                    </p>
                    <time className="activity-item__time" dateTime={item.at} title={new Date(item.at).toLocaleString()}>
                      {formatRelative(item.at)}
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
