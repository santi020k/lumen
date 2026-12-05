import type { ReactNode } from 'react'
import type { Activity, Member, Project } from '../data'
import { Avatar, ProgressBar, StatusBadge } from '../components/Display'
import { ActivityIcon, AlertCircleIcon, AlertIcon, FolderIcon, GaugeIcon, WalletIcon } from '../components/icons'
import { PageHeader } from '../components/PageHeader'
import { hrefFor } from '../hooks/useHashRoute'
import { formatCurrency, formatDateTime, formatRelativeTime } from '../lib/format'

interface DashboardProps {
  projects: Project[]
  members: Member[]
  activity: Activity[]
}

export function Dashboard({ projects, members, activity }: DashboardProps) {
  const memberById = new Map(members.map((member) => [member.id, member]))
  const activeCount = projects.filter((project) => project.status === 'active').length
  const atRiskCount = projects.filter((project) => project.status === 'at-risk').length
  const averageProgress =
    projects.length > 0 ? Math.round(projects.reduce((sum, project) => sum + project.progress, 0) / projects.length) : 0
  const totalBudget = projects.reduce((sum, project) => sum + project.budget, 0)
  const totalSpent = projects.reduce((sum, project) => sum + project.spent, 0)
  const spentPercent = totalBudget > 0 ? Math.round((totalSpent / totalBudget) * 100) : 0
  const overBudget = projects.filter((project) => project.spent > project.budget)
  const recentActivity = [...activity].sort((a, b) => b.at.localeCompare(a.at))
  const byProgress = [...projects].sort((a, b) => b.progress - a.progress)
  const now = Date.now()

  return (
    <>
      <PageHeader
        title="Dashboard"
        description={`An overview of ${projects.length} ${projects.length === 1 ? 'project' : 'projects'} across your team.`}
      />

      {overBudget.length > 0 ? <OverBudgetBanner projects={overBudget} /> : null}

      <section aria-labelledby="stats-heading" className="section">
        <h2 id="stats-heading" className="visually-hidden">
          Key figures
        </h2>
        <ul className="stat-grid">
          <StatTile icon={<FolderIcon />} label="Active projects" value={String(activeCount)} detail={`of ${projects.length} total`} />
          <StatTile
            icon={<AlertIcon />}
            label="At-risk projects"
            value={String(atRiskCount)}
            detail={atRiskCount === 1 ? 'needs attention' : 'need attention'}
            tone={atRiskCount > 0 ? 'danger' : 'default'}
          />
          <StatTile
            icon={<GaugeIcon />}
            label="Average progress"
            value={`${averageProgress}%`}
            footer={<ProgressBar value={averageProgress} label="Average progress" />}
          />
          <StatTile
            icon={<WalletIcon />}
            label="Spent vs budget"
            value={formatCurrency(totalSpent)}
            detail={`of ${formatCurrency(totalBudget)} (${spentPercent}%)`}
            footer={
              <ProgressBar
                value={spentPercent}
                label="Total spent as a share of total budget"
                tone={spentPercent > 100 ? 'danger' : 'default'}
              />
            }
          />
        </ul>
      </section>

      <div className="dashboard-columns">
        <section className="card" aria-labelledby="progress-heading">
          <div className="card-header">
            <h2 id="progress-heading" className="card-title">
              Project progress
            </h2>
            <a className="text-link" href={hrefFor('projects')}>
              View all projects
            </a>
          </div>
          {byProgress.length === 0 ? (
            <p className="muted card-body">No projects yet.</p>
          ) : (
            <ul className="progress-list">
              {byProgress.map((project) => (
                <li key={project.id} className="progress-list-item">
                  <div className="progress-list-top">
                    <span className="progress-list-name">{project.name}</span>
                    <StatusBadge status={project.status} />
                  </div>
                  <div className="progress-list-bar">
                    <ProgressBar
                      value={project.progress}
                      label={`${project.name} progress`}
                      tone={project.status === 'done' ? 'success' : project.status === 'at-risk' ? 'danger' : 'default'}
                    />
                    <span className="progress-value">{project.progress}%</span>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </section>

        <section className="card" aria-labelledby="activity-heading">
          <div className="card-header">
            <h2 id="activity-heading" className="card-title">
              <ActivityIcon width={18} height={18} className="card-title-icon" />
              Recent activity
            </h2>
          </div>
          <ol className="activity-list">
            {recentActivity.map((item) => {
              const member = memberById.get(item.memberId)
              const name = member?.name ?? 'Someone'
              return (
                <li key={item.id} className="activity-item">
                  <Avatar initials={member?.initials ?? '?'} seed={item.memberId} />
                  <div className="activity-body">
                    <p className="activity-text">
                      <strong>{name}</strong> {item.message}
                    </p>
                    <time className="activity-time" dateTime={item.at} title={formatDateTime(item.at)}>
                      {formatRelativeTime(item.at, now)}
                    </time>
                  </div>
                </li>
              )
            })}
          </ol>
        </section>
      </div>
    </>
  )
}

interface StatTileProps {
  icon: ReactNode
  label: string
  value: string
  detail?: string
  footer?: ReactNode
  tone?: 'default' | 'danger'
}

function StatTile({ icon, label, value, detail, footer, tone = 'default' }: StatTileProps) {
  return (
    <li className={`stat-tile stat-tile--${tone}`}>
      <div className="stat-top">
        <p className="stat-label">
          {label}
        </p>
        <span className="stat-icon" aria-hidden="true">
          {icon}
        </span>
      </div>
      <p className="stat-value">{value}</p>
      {detail ? <p className="stat-detail">{detail}</p> : null}
      {footer ? <div className="stat-footer">{footer}</div> : null}
    </li>
  )
}

function OverBudgetBanner({ projects }: { projects: Project[] }) {
  return (
    <section className="banner banner--warning" aria-labelledby="over-budget-heading">
      <AlertIcon className="banner-icon" />
      <div className="banner-body">
        <h2 id="over-budget-heading" className="banner-title">
          {projects.length === 1 ? '1 project is over budget' : `${projects.length} projects are over budget`}
        </h2>
        <ul className="banner-list">
          {projects.map((project) => (
            <li key={project.id}>
              <AlertCircleIcon width={14} height={14} aria-hidden="true" />
              <span>
                <strong>{project.name}</strong>: {formatCurrency(project.spent)} spent of {formatCurrency(project.budget)} (
                {formatCurrency(project.spent - project.budget)} over)
              </span>
            </li>
          ))}
        </ul>
      </div>
    </section>
  )
}
