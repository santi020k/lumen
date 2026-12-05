import { useMemo, type ReactNode } from 'react'
import { Avatar } from '../components/Avatar'
import { Icon, type IconName } from '../components/Icon'
import { ProgressBar } from '../components/ProgressBar'
import { StatusBadge } from '../components/StatusBadge'
import type { Activity, Member, Project } from '../data'
import { routeHref } from '../hooks/useHashRoute'
import { useNow } from '../hooks/useNow'
import { formatCurrency, formatDate, formatDateTime, formatRelative, percent } from '../lib/format'
import './Dashboard.css'

interface DashboardProps {
  projects: Project[]
  members: Member[]
  activity: Activity[]
}

interface StatTileProps {
  label: string
  value: string
  meta: string
  icon: IconName
  tone?: 'accent' | 'danger' | 'success'
  children?: ReactNode
}

function StatTile({ label, value, meta, icon, tone = 'accent', children }: StatTileProps) {
  return (
    <li className="card stat-tile">
      <div className="stat-tile__head">
        <h2 className="stat-tile__label">{label}</h2>
        <span className={`stat-tile__icon stat-tile__icon--${tone}`}>
          <Icon name={icon} size={16} />
        </span>
      </div>
      <p className="stat-tile__value">{value}</p>
      {children}
      <p className="stat-tile__meta">{meta}</p>
    </li>
  )
}

export function Dashboard({ projects, members, activity }: DashboardProps) {
  const now = useNow()
  const memberById = useMemo(() => new Map(members.map((member) => [member.id, member])), [members])

  const stats = useMemo(() => {
    const active = projects.filter((project) => project.status === 'active').length
    const atRisk = projects.filter((project) => project.status === 'at-risk').length
    const averageProgress =
      projects.length === 0
        ? 0
        : Math.round(projects.reduce((sum, project) => sum + project.progress, 0) / projects.length)
    const totalBudget = projects.reduce((sum, project) => sum + project.budget, 0)
    const totalSpent = projects.reduce((sum, project) => sum + project.spent, 0)
    return { active, atRisk, averageProgress, totalBudget, totalSpent }
  }, [projects])

  const overBudget = useMemo(() => projects.filter((project) => project.spent > project.budget), [projects])

  const byDueDate = useMemo(
    () => [...projects].sort((a, b) => a.dueDate.localeCompare(b.dueDate)),
    [projects]
  )

  const recentActivity = useMemo(
    () => [...activity].sort((a, b) => b.at.localeCompare(a.at)),
    [activity]
  )

  const spentPercent = percent(stats.totalSpent, stats.totalBudget)

  return (
    <div className="page">
      <div className="page-header">
        <div>
          <h1 className="page-title">Dashboard</h1>
          <p className="page-subtitle">A snapshot of every project across the team.</p>
        </div>
      </div>

      {overBudget.length > 0 ? (
        <section className="banner" aria-labelledby="budget-warning-title">
          <Icon name="alert" size={20} className="banner__icon" />
          <div className="banner__content">
            <h2 id="budget-warning-title" className="banner__title">
              {overBudget.length === 1 ? '1 project is over budget' : `${overBudget.length} projects are over budget`}
            </h2>
            <ul className="banner__list">
              {overBudget.map((project) => (
                <li key={project.id}>
                  <strong>{project.name}</strong>: {formatCurrency(project.spent)} spent of{' '}
                  {formatCurrency(project.budget)} ({formatCurrency(project.spent - project.budget)} over)
                </li>
              ))}
            </ul>
            <a className="banner__link" href={routeHref('projects')}>
              Review projects
            </a>
          </div>
        </section>
      ) : null}

      <section aria-labelledby="overview-title">
        <h2 id="overview-title" className="sr-only">
          Overview
        </h2>
        <ul className="stat-grid">
          <StatTile
            label="Active projects"
            value={String(stats.active)}
            meta={`of ${projects.length} total projects`}
            icon="pulse"
          />
          <StatTile
            label="At-risk projects"
            value={String(stats.atRisk)}
            meta={stats.atRisk === 0 ? 'Everything is on track' : 'Need attention this week'}
            icon="flag"
            tone="danger"
          />
          <StatTile
            label="Average progress"
            value={`${stats.averageProgress}%`}
            meta="Across all projects"
            icon="chart"
            tone="success"
          />
          <StatTile
            label="Spent vs budget"
            value={formatCurrency(stats.totalSpent)}
            meta={`of ${formatCurrency(stats.totalBudget)} total budget`}
            icon="dollar"
          >
            <ProgressBar
              value={spentPercent}
              label="Share of total budget spent"
              tone={stats.totalSpent > stats.totalBudget ? 'danger' : 'default'}
            />
          </StatTile>
        </ul>
      </section>

      <div className="dash-grid">
        <section className="card panel" aria-labelledby="progress-title">
          <div className="panel__header">
            <h2 id="progress-title" className="panel__title">
              Project progress
            </h2>
            <a className="panel__link" href={routeHref('projects')}>
              View all
            </a>
          </div>
          {byDueDate.length === 0 ? (
            <p className="panel__empty">No projects yet.</p>
          ) : (
            <ul className="progress-list">
              {byDueDate.map((project) => (
                <li key={project.id} className="progress-list__item">
                  <div className="progress-list__info">
                    <span className="progress-list__name">{project.name}</span>
                    <span className="progress-list__meta">
                      {memberById.get(project.ownerId)?.name ?? 'Unassigned'} · Due{' '}
                      <time dateTime={project.dueDate}>{formatDate(project.dueDate)}</time>
                    </span>
                  </div>
                  <StatusBadge status={project.status} />
                  <div className="progress-list__bar">
                    <ProgressBar
                      value={project.progress}
                      label={`${project.name} progress`}
                      tone={project.status === 'done' ? 'success' : project.status === 'at-risk' ? 'danger' : 'default'}
                    />
                  </div>
                </li>
              ))}
            </ul>
          )}
        </section>

        <section className="card panel" aria-labelledby="activity-title">
          <div className="panel__header">
            <h2 id="activity-title" className="panel__title">
              Recent activity
            </h2>
          </div>
          <ol className="activity-list">
            {recentActivity.map((item) => {
              const member = memberById.get(item.memberId)
              return (
                <li key={item.id} className="activity-list__item">
                  <Avatar member={member} />
                  <div className="activity-list__body">
                    <p className="activity-list__text">
                      <strong>{member?.name ?? 'Someone'}</strong> {item.message}
                    </p>
                    <time className="activity-list__time" dateTime={item.at} title={formatDateTime(item.at)}>
                      {formatRelative(item.at, now)}
                    </time>
                  </div>
                </li>
              )
            })}
          </ol>
        </section>
      </div>
    </div>
  )
}
