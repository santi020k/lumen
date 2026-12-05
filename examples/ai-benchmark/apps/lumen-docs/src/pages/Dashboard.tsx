import {
  Alert,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  Link,
  PageHeader,
  Progress,
  Stat,
  StatDescription,
  StatGroup
} from '@santi020k/lumen-react'
import { Icon, Wallet } from '@santi020k/lumen-react/icons'
import { useMemo } from 'react'
import type { Activity, Member, Project } from '../data'
import { MemberAvatar } from '../components/MemberAvatar'
import { StatusBadge } from '../components/StatusBadge'
import { formatCompactCurrency, formatCurrency, formatDateTime, formatRelativeTime } from '../lib/format'

interface DashboardProps {
  activity: readonly Activity[]
  density: 'comfortable' | 'compact'
  members: readonly Member[]
  now: number
  projects: readonly Project[]
}

export function Dashboard({ activity, density, members, now, projects }: DashboardProps) {
  const memberById = useMemo(() => new Map(members.map(member => [member.id, member])), [members])

  const stats = useMemo(() => {
    const active = projects.filter(project => project.status === 'active').length
    const atRisk = projects.filter(project => project.status === 'at-risk').length
    const averageProgress = projects.length
      ? Math.round(projects.reduce((sum, project) => sum + project.progress, 0) / projects.length)
      : 0
    const spent = projects.reduce((sum, project) => sum + project.spent, 0)
    const budget = projects.reduce((sum, project) => sum + project.budget, 0)

    return { active, atRisk, averageProgress, budget, spent }
  }, [projects])

  const overBudget = projects.filter(project => project.spent > project.budget)
  const budgetUsed = stats.budget > 0 ? Math.round((stats.spent / stats.budget) * 100) : 0
  const sortedActivity = [...activity].sort((a, b) => b.at.localeCompare(a.at))

  return (
    <div className="page">
      <PageHeader
        description="A snapshot of delivery, risk and spend across every project."
        headingLevel={1}
        title="Dashboard"
      />

      {overBudget.length > 0 && (
        <Alert aria-labelledby="over-budget-title" className="budget-alert" variant="warning">
          <Icon decorative icon={Wallet} />
          <h2 className="budget-alert__title" id="over-budget-title">
            {overBudget.length === 1 ? '1 project is over budget' : `${overBudget.length} projects are over budget`}
          </h2>
          <ul className="budget-alert__list">
            {overBudget.map(project => (
              <li key={project.id}>
                <strong>{project.name}</strong>: spent {formatCurrency(project.spent)} of{' '}
                {formatCurrency(project.budget)} ({formatCurrency(project.spent - project.budget)} over)
              </li>
            ))}
          </ul>
        </Alert>
      )}

      <StatGroup aria-label="Portfolio summary" className="stat-grid" role="group">
        <Stat as="article" label="Active projects" value={String(stats.active)}>
          <StatDescription>of {projects.length} projects in total</StatDescription>
        </Stat>
        <Stat
          as="article"
          label="At-risk projects"
          tone={stats.atRisk > 0 ? 'warning' : 'success'}
          value={String(stats.atRisk)}
        >
          <StatDescription>{stats.atRisk > 0 ? 'Need attention this week' : 'Nothing flagged'}</StatDescription>
        </Stat>
        <Stat as="article" label="Average progress" value={`${stats.averageProgress}%`}>
          <Progress aria-label="Average progress across projects" value={stats.averageProgress} />
        </Stat>
        <Stat
          as="article"
          label="Total spent vs budget"
          tone={stats.spent > stats.budget ? 'danger' : 'default'}
          value={`${formatCompactCurrency(stats.spent)} / ${formatCompactCurrency(stats.budget)}`}
        >
          <StatDescription>
            {formatCurrency(stats.spent)} of {formatCurrency(stats.budget)} ({budgetUsed}% used)
          </StatDescription>
        </Stat>
      </StatGroup>

      <div className="dashboard-columns">
        <Card as="section" aria-labelledby="progress-title" density={density}>
          <CardHeader>
            <CardTitle as="h2" id="progress-title">
              Project progress
            </CardTitle>
            <CardDescription>Completion for each project, by status.</CardDescription>
          </CardHeader>
          <CardContent>
            <ul className="progress-list" role="list">
              {projects.map(project => (
                <li className="progress-list__item" key={project.id}>
                  <div className="progress-list__meta">
                    <span className="progress-list__name" id={`progress-${project.id}`}>
                      {project.name}
                    </span>
                    <StatusBadge status={project.status} />
                    <span className="progress-list__value">{project.progress}%</span>
                  </div>
                  <Progress aria-labelledby={`progress-${project.id}`} value={project.progress} />
                </li>
              ))}
            </ul>
            {projects.length === 0 && (
              <p className="muted">
                No projects yet. <Link href="#/projects">Create one</Link>.
              </p>
            )}
          </CardContent>
        </Card>

        <Card as="section" aria-labelledby="activity-title" density={density}>
          <CardHeader>
            <CardTitle as="h2" id="activity-title">
              Recent activity
            </CardTitle>
            <CardDescription>Latest updates from the team.</CardDescription>
          </CardHeader>
          <CardContent>
            <ol className="activity-list" role="list">
              {sortedActivity.map(item => {
                const member = memberById.get(item.memberId)

                return (
                  <li className="activity-list__item" key={item.id}>
                    <MemberAvatar member={member} />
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
            </ol>
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
