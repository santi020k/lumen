import { useMemo, type ReactNode } from 'react'
import {
  ActivityIcon,
  AlertTriangleIcon,
  FolderKanbanIcon,
  GaugeIcon,
  WalletIcon
} from 'lucide-react'
import type { Activity, Member, Project } from '@/data'
import { cn } from '@/lib/utils'
import { formatCurrency, formatDateTime, formatRelativeTime, percent } from '@/lib/format'
import { statusBadgeClasses, statusLabels } from '@/lib/project-meta'
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert'
import { Avatar, AvatarFallback } from '@/components/ui/avatar'
import { Badge } from '@/components/ui/badge'
import {
  Card,
  CardAction,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle
} from '@/components/ui/card'
import { Progress, ProgressLabel, ProgressValue } from '@/components/ui/progress'

interface DashboardPageProps {
  projects: Project[]
  members: Member[]
  activity: Activity[]
}

interface StatTileProps {
  label: string
  value: string
  hint: ReactNode
  icon: ReactNode
  children?: ReactNode
}

function StatTile({ label, value, hint, icon, children }: StatTileProps) {
  return (
    <li>
      <Card className="h-full">
        <CardHeader>
          <CardDescription>
            <h3 className="font-medium">{label}</h3>
          </CardDescription>
          <CardAction>
            <span className="flex size-8 items-center justify-center rounded-lg bg-muted text-foreground">
              {icon}
            </span>
          </CardAction>
          <p className="text-2xl font-semibold tracking-tight tabular-nums">{value}</p>
        </CardHeader>
        <CardContent className="flex flex-col gap-3">
          {children}
          <p className="text-sm text-muted-foreground">{hint}</p>
        </CardContent>
      </Card>
    </li>
  )
}

export function DashboardPage({ projects, members, activity }: DashboardPageProps) {
  const memberById = useMemo(() => new Map(members.map((m) => [m.id, m])), [members])

  const stats = useMemo(() => {
    const active = projects.filter((p) => p.status === 'active').length
    const atRisk = projects.filter((p) => p.status === 'at-risk').length
    const avgProgress = projects.length
      ? Math.round(projects.reduce((sum, p) => sum + p.progress, 0) / projects.length)
      : 0
    const spent = projects.reduce((sum, p) => sum + p.spent, 0)
    const budget = projects.reduce((sum, p) => sum + p.budget, 0)
    return { active, atRisk, avgProgress, spent, budget }
  }, [projects])

  const overBudget = projects.filter((p) => p.spent > p.budget)
  const recentActivity = [...activity].sort((a, b) => b.at.localeCompare(a.at))
  const now = Date.now()
  const spentPercent = percent(stats.spent, stats.budget)

  return (
    <div className="page-stack">
      <div className="flex flex-col gap-1">
        <h1 className="text-2xl font-semibold tracking-tight">Dashboard</h1>
        <p className="text-muted-foreground">A snapshot of every project, its budget and the latest team activity.</p>
      </div>

      {overBudget.length > 0 && (
        <Alert variant="destructive" className="border-destructive/40 bg-destructive/5">
          <AlertTriangleIcon aria-hidden="true" />
          <AlertTitle>
            {overBudget.length === 1
              ? '1 project is over budget'
              : `${overBudget.length} projects are over budget`}
          </AlertTitle>
          <AlertDescription className="text-foreground">
            <ul className="mt-1 flex flex-col gap-1">
              {overBudget.map((p) => (
                <li key={p.id}>
                  <span className="font-medium">{p.name}</span>: spent {formatCurrency(p.spent)} of{' '}
                  {formatCurrency(p.budget)} ({formatCurrency(p.spent - p.budget)} over)
                </li>
              ))}
            </ul>
          </AlertDescription>
        </Alert>
      )}

      <section aria-labelledby="stats-heading">
        <h2 id="stats-heading" className="sr-only">
          Key metrics
        </h2>
        <ul className="stat-grid">
          <StatTile
            label="Active projects"
            value={String(stats.active)}
            hint={`of ${projects.length} projects in total`}
            icon={<FolderKanbanIcon className="size-4" aria-hidden="true" />}
          />
          <StatTile
            label="At-risk projects"
            value={String(stats.atRisk)}
            hint={stats.atRisk > 0 ? 'Need attention this week' : 'Nothing flagged right now'}
            icon={<AlertTriangleIcon className="size-4" aria-hidden="true" />}
          />
          <StatTile
            label="Average progress"
            value={`${stats.avgProgress}%`}
            hint="Across all projects"
            icon={<GaugeIcon className="size-4" aria-hidden="true" />}
          >
            <Progress value={stats.avgProgress} aria-label="Average progress" />
          </StatTile>
          <StatTile
            label="Spent vs budget"
            value={formatCurrency(stats.spent)}
            hint={`of ${formatCurrency(stats.budget)} total budget (${spentPercent}%)`}
            icon={<WalletIcon className="size-4" aria-hidden="true" />}
          >
            <Progress value={Math.min(spentPercent, 100)} aria-label="Share of total budget spent" />
          </StatTile>
        </ul>
      </section>

      <div className="dashboard-grid">
        <Card>
          <CardHeader>
            <CardTitle>
              <h2 id="progress-heading">Project progress</h2>
            </CardTitle>
            <CardDescription>Completion for each project, ordered by due date.</CardDescription>
          </CardHeader>
          <CardContent>
            {projects.length === 0 ? (
              <p className="text-muted-foreground">No projects yet.</p>
            ) : (
              <ul aria-labelledby="progress-heading" className="flex flex-col gap-5 compact:gap-3">
                {[...projects]
                  .sort((a, b) => a.dueDate.localeCompare(b.dueDate))
                  .map((p) => (
                    <li key={p.id} className="flex items-end gap-3">
                      <Progress value={p.progress} className="min-w-0 flex-1 gap-x-3 gap-y-2">
                        <ProgressLabel className="min-w-0 truncate">{p.name}</ProgressLabel>
                        <ProgressValue />
                      </Progress>
                      <Badge className={cn('w-18 border-transparent', statusBadgeClasses[p.status])}>
                        {statusLabels[p.status]}
                      </Badge>
                    </li>
                  ))}
              </ul>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>
              <h2 id="activity-heading">Recent activity</h2>
            </CardTitle>
            <CardDescription>Latest updates from the team.</CardDescription>
            <CardAction>
              <ActivityIcon className="size-4 text-muted-foreground" aria-hidden="true" />
            </CardAction>
          </CardHeader>
          <CardContent>
            <ol aria-labelledby="activity-heading" className="flex flex-col gap-4 compact:gap-2.5">
              {recentActivity.map((item) => {
                const member = memberById.get(item.memberId)
                const name = member?.name ?? 'Someone'
                return (
                  <li key={item.id} className="flex items-start gap-3">
                    <Avatar aria-hidden="true">
                      <AvatarFallback className="bg-secondary text-xs font-medium text-secondary-foreground">
                        {member?.initials ?? '?'}
                      </AvatarFallback>
                    </Avatar>
                    <div className="flex min-w-0 flex-col gap-0.5">
                      <p className="leading-snug">
                        <span className="font-medium">{name}</span> {item.message}
                      </p>
                      <time dateTime={item.at} title={formatDateTime(item.at)} className="text-xs text-muted-foreground">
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
