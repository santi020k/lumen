import { ActivityIcon, GaugeIcon, TriangleAlertIcon, WalletIcon } from 'lucide-react'
import type { ComponentType, SVGProps } from 'react'

import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert'
import { Avatar, AvatarFallback } from '@/components/ui/avatar'
import { Card, CardAction, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Progress, ProgressLabel, ProgressValue } from '@/components/ui/progress'
import { StatusBadge } from '@/components/status-badge'
import type { Activity, Member, Project } from '@/data'
import { formatCompactCurrency, formatCurrency, formatRelativeTime } from '@/lib/format'

interface DashboardProps {
  projects: Project[]
  members: Member[]
  activity: Activity[]
  compact: boolean
}

interface StatTileProps {
  title: string
  value: string
  detail: string
  icon: ComponentType<SVGProps<SVGSVGElement>>
  compact: boolean
}

function StatTile({ title, value, detail, icon: Icon, compact }: StatTileProps) {
  return (
    <Card size={compact ? 'sm' : 'default'}>
      <CardHeader>
        <CardTitle>
          <h3>{title}</h3>
        </CardTitle>
        <CardAction>
          <Icon aria-hidden="true" className="size-4 text-muted-foreground" />
        </CardAction>
      </CardHeader>
      <CardContent className="flex flex-col gap-1">
        <p className="font-heading text-2xl font-semibold tabular-nums">{value}</p>
        <p className="text-muted-foreground">{detail}</p>
      </CardContent>
    </Card>
  )
}

export function Dashboard({ projects, members, activity, compact }: DashboardProps) {
  const active = projects.filter((p) => p.status === 'active').length
  const atRisk = projects.filter((p) => p.status === 'at-risk').length
  const averageProgress = projects.length
    ? Math.round(projects.reduce((sum, p) => sum + p.progress, 0) / projects.length)
    : 0
  const totalSpent = projects.reduce((sum, p) => sum + p.spent, 0)
  const totalBudget = projects.reduce((sum, p) => sum + p.budget, 0)
  const spentShare = totalBudget > 0 ? Math.round((totalSpent / totalBudget) * 100) : 0
  const overBudget = projects.filter((p) => p.spent > p.budget)
  const memberById = new Map(members.map((m) => [m.id, m]))
  const cardSize = compact ? 'sm' : 'default'

  return (
    <div className="page-section">
      <div className="flex flex-col gap-1">
        <h1 className="font-heading text-2xl font-semibold tracking-tight">Dashboard</h1>
        <p className="text-muted-foreground">A snapshot of every project in flight.</p>
      </div>

      {overBudget.length > 0 && (
        <Alert variant="destructive">
          <TriangleAlertIcon aria-hidden="true" />
          <AlertTitle>
            {overBudget.length === 1 ? '1 project is over budget' : `${overBudget.length} projects are over budget`}
          </AlertTitle>
          <AlertDescription>
            <ul className="flex flex-col gap-0.5">
              {overBudget.map((p) => (
                <li key={p.id}>
                  <span className="font-medium">{p.name}</span>: {formatCurrency(p.spent)} spent of{' '}
                  {formatCurrency(p.budget)} ({formatCurrency(p.spent - p.budget)} over)
                </li>
              ))}
            </ul>
          </AlertDescription>
        </Alert>
      )}

      <section aria-labelledby="stats-heading">
        <h2 id="stats-heading" className="sr-only">
          Key figures
        </h2>
        <div className="stat-grid">
          <StatTile
            title="Active projects"
            value={String(active)}
            detail={`of ${projects.length} total projects`}
            icon={ActivityIcon}
            compact={compact}
          />
          <StatTile
            title="At-risk projects"
            value={String(atRisk)}
            detail={atRisk === 0 ? 'Nothing flagged right now' : 'Need attention this week'}
            icon={TriangleAlertIcon}
            compact={compact}
          />
          <StatTile
            title="Average progress"
            value={`${averageProgress}%`}
            detail="Across all projects"
            icon={GaugeIcon}
            compact={compact}
          />
          <StatTile
            title="Spent vs budget"
            value={`${formatCompactCurrency(totalSpent)} / ${formatCompactCurrency(totalBudget)}`}
            detail={`${spentShare}% of total budget used`}
            icon={WalletIcon}
            compact={compact}
          />
        </div>
      </section>

      <div className="dashboard-grid">
        <section aria-labelledby="progress-heading" className="min-w-0">
        <Card size={cardSize} className="h-full">
          <CardHeader>
            <CardTitle>
              <h2 id="progress-heading">Project progress</h2>
            </CardTitle>
            <CardDescription>Completion for each project.</CardDescription>
          </CardHeader>
          <CardContent>
            {projects.length === 0 ? (
              <p className="text-muted-foreground">No projects yet.</p>
            ) : (
              <ul className="flex flex-col gap-(--section-gap)">
                {projects.map((p) => (
                  <li key={p.id} className="flex flex-col gap-2">
                    <Progress value={p.progress}>
                      <ProgressLabel className="min-w-0 truncate">{p.name}</ProgressLabel>
                      <ProgressValue />
                    </Progress>
                    <div>
                      <StatusBadge status={p.status} />
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </CardContent>
        </Card>
        </section>

        <section aria-labelledby="activity-heading" className="min-w-0">
        <Card size={cardSize} className="h-full">
          <CardHeader>
            <CardTitle>
              <h2 id="activity-heading">Recent activity</h2>
            </CardTitle>
            <CardDescription>What the team has been up to.</CardDescription>
          </CardHeader>
          <CardContent>
            <ul className="flex flex-col gap-(--section-gap)">
              {activity.map((item) => {
                const member = memberById.get(item.memberId)
                const name = member ? member.name : 'Someone'
                return (
                  <li key={item.id} className="flex items-start gap-3">
                    <Avatar aria-hidden="true">
                      <AvatarFallback>{member ? member.initials : '?'}</AvatarFallback>
                    </Avatar>
                    <div className="flex min-w-0 flex-col gap-0.5">
                      <p>
                        <span className="font-medium">{name}</span> {item.message}
                      </p>
                      <time dateTime={item.at} className="text-xs text-muted-foreground" title={new Date(item.at).toLocaleString()}>
                        {formatRelativeTime(item.at)}
                      </time>
                    </div>
                  </li>
                )
              })}
            </ul>
          </CardContent>
        </Card>
        </section>
      </div>
    </div>
  )
}
