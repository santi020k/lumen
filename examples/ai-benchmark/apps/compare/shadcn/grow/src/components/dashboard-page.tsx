import { useMemo } from 'react'
import { TriangleAlertIcon } from 'lucide-react'

import { StatusBadge } from '@/components/status-badge'
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert'
import { Avatar, AvatarFallback } from '@/components/ui/avatar'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Progress, ProgressLabel, ProgressValue } from '@/components/ui/progress'
import type { Activity, Member, Project } from '@/data'
import { useDensity } from '@/hooks/use-density'
import { formatCurrency, formatPercent, formatRelativeTime } from '@/lib/format'
import { memberById } from '@/lib/projects'

interface DashboardPageProps {
  projects: readonly Project[]
  members: readonly Member[]
  activity: readonly Activity[]
}

interface Stat {
  label: string
  value: string
  detail: string
}

export function DashboardPage({ projects, members, activity }: DashboardPageProps) {
  const density = useDensity()
  const cardSize = density === 'compact' ? 'sm' : 'default'

  const stats = useMemo<Stat[]>(() => {
    const active = projects.filter((project) => project.status === 'active').length
    const atRisk = projects.filter((project) => project.status === 'at-risk').length
    const averageProgress = projects.length
      ? projects.reduce((sum, project) => sum + project.progress, 0) / projects.length
      : 0
    const spent = projects.reduce((sum, project) => sum + project.spent, 0)
    const budget = projects.reduce((sum, project) => sum + project.budget, 0)
    const usage = budget > 0 ? (spent / budget) * 100 : 0

    return [
      { label: 'Active projects', value: String(active), detail: `of ${projects.length} total` },
      { label: 'At-risk projects', value: String(atRisk), detail: atRisk === 1 ? 'needs attention' : 'need attention' },
      { label: 'Average progress', value: formatPercent(averageProgress), detail: 'across all projects' },
      {
        label: 'Total spent vs budget',
        value: formatCurrency(spent),
        detail: `of ${formatCurrency(budget)} (${formatPercent(usage)} used)`
      }
    ]
  }, [projects])

  const overBudget = projects.filter((project) => project.spent > project.budget)
  const sortedActivity = [...activity].sort((a, b) => b.at.localeCompare(a.at))
  const now = Date.now()

  return (
    <div className="page">
      <div className="page-header">
        <div className="flex flex-col gap-1">
          <h1 className="font-heading text-2xl font-semibold tracking-tight">Dashboard</h1>
          <p className="text-sm text-muted-foreground">A snapshot of every project in flight.</p>
        </div>
      </div>

      {overBudget.length > 0 && (
        <Alert variant="destructive">
          <TriangleAlertIcon aria-hidden="true" />
          <AlertTitle>
            {overBudget.length === 1 ? '1 project is over budget' : `${overBudget.length} projects are over budget`}
          </AlertTitle>
          <AlertDescription>
            <ul className="flex flex-col gap-0.5">
              {overBudget.map((project) => (
                <li key={project.id}>
                  <span className="font-medium">{project.name}</span>: {formatCurrency(project.spent)} spent of{' '}
                  {formatCurrency(project.budget)} ({formatCurrency(project.spent - project.budget)} over)
                </li>
              ))}
            </ul>
          </AlertDescription>
        </Alert>
      )}

      <section aria-labelledby="stats-heading" className="section-stack">
        <h2 id="stats-heading" className="sr-only">
          Key numbers
        </h2>
        <ul className="stat-grid">
          {stats.map((stat) => (
            <li key={stat.label} className="min-w-0">
              <Card size={cardSize} className="h-full">
                <CardHeader>
                  <CardDescription>{stat.label}</CardDescription>
                  <CardTitle className="text-2xl font-semibold tabular-nums">{stat.value}</CardTitle>
                </CardHeader>
                <CardContent>
                  <p className="text-sm text-muted-foreground">{stat.detail}</p>
                </CardContent>
              </Card>
            </li>
          ))}
        </ul>
      </section>

      <div className="dashboard-grid">
        <section aria-labelledby="progress-heading" className="min-w-0">
        <Card size={cardSize}>
          <CardHeader>
            <CardTitle>
              <h2 id="progress-heading">Project progress</h2>
            </CardTitle>
            <CardDescription>Completion for each project.</CardDescription>
          </CardHeader>
          <CardContent>
            {projects.length === 0 ? (
              <p className="text-sm text-muted-foreground">No projects yet.</p>
            ) : (
              <ul className="section-stack">
                {projects.map((project) => (
                  <li key={project.id} className="flex flex-col gap-1.5">
                    <Progress value={project.progress}>
                      <ProgressLabel className="min-w-0 flex-1 truncate">{project.name}</ProgressLabel>
                      <ProgressValue />
                    </Progress>
                    <div className="flex items-center justify-between gap-2 text-xs text-muted-foreground">
                      <span className="truncate">{memberById(members, project.ownerId)?.name ?? 'Unassigned'}</span>
                      <StatusBadge status={project.status} />
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </CardContent>
        </Card>
        </section>

        <section aria-labelledby="activity-heading" className="min-w-0">
        <Card size={cardSize}>
          <CardHeader>
            <CardTitle>
              <h2 id="activity-heading">Recent activity</h2>
            </CardTitle>
            <CardDescription>Latest updates from the team.</CardDescription>
          </CardHeader>
          <CardContent>
            <ol className="section-stack">
              {sortedActivity.map((item) => {
                const member = memberById(members, item.memberId)

                return (
                  <li key={item.id} className="flex items-start gap-3">
                    <Avatar aria-hidden="true">
                      <AvatarFallback>{member?.initials ?? '?'}</AvatarFallback>
                    </Avatar>
                    <div className="flex min-w-0 flex-col gap-0.5">
                      <p className="text-sm">
                        <span className="font-medium">{member?.name ?? 'Someone'}</span> {item.message}
                      </p>
                      <time dateTime={item.at} className="text-xs text-muted-foreground" title={new Date(item.at).toLocaleString()}>
                        {formatRelativeTime(item.at, now)}
                      </time>
                    </div>
                  </li>
                )
              })}
            </ol>
          </CardContent>
        </Card>
        </section>
      </div>
    </div>
  )
}
