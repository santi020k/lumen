import { TriangleAlertIcon } from 'lucide-react'

import type { Activity, Member, Project } from '@/data'
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert'
import { Avatar, AvatarFallback } from '@/components/ui/avatar'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Progress, ProgressLabel, ProgressValue } from '@/components/ui/progress'
import { formatMoney, relativeTime } from '@/lib/format'

interface DashboardProps {
  projects: Project[]
  members: Member[]
  activity: Activity[]
}

function StatTile({ title, value, hint }: { title: string; value: string; hint: string }) {
  return (
    <Card size="sm">
      <CardHeader>
        <CardDescription>{title}</CardDescription>
        <CardTitle className="text-2xl font-semibold tabular-nums">{value}</CardTitle>
      </CardHeader>
      <CardContent className="text-sm text-muted-foreground">{hint}</CardContent>
    </Card>
  )
}

export function Dashboard({ projects, members, activity }: DashboardProps) {
  const active = projects.filter(p => p.status === 'active').length
  const atRisk = projects.filter(p => p.status === 'at-risk').length
  const average = projects.length
    ? Math.round(projects.reduce((sum, p) => sum + p.progress, 0) / projects.length)
    : 0
  const spent = projects.reduce((sum, p) => sum + p.spent, 0)
  const budget = projects.reduce((sum, p) => sum + p.budget, 0)
  const overBudget = projects.filter(p => p.spent > p.budget)
  const memberById = new Map(members.map(m => [m.id, m]))

  return (
    <div className="flex flex-col gap-(--density-gap)">
      <h1 className="text-2xl font-semibold">Dashboard</h1>

      {overBudget.length > 0 && (
        <Alert variant="destructive">
          <TriangleAlertIcon aria-hidden="true" />
          <AlertTitle>
            {overBudget.length} {overBudget.length === 1 ? 'project is' : 'projects are'} over budget
          </AlertTitle>
          <AlertDescription>
            <ul className="flex flex-col gap-0.5">
              {overBudget.map(p => (
                <li key={p.id}>
                  <span className="font-medium">{p.name}</span>: {formatMoney(p.spent)} spent of{' '}
                  {formatMoney(p.budget)} ({formatMoney(p.spent - p.budget)} over)
                </li>
              ))}
            </ul>
          </AlertDescription>
        </Alert>
      )}

      <section aria-label="Key figures" className="grid-tiles">
        <StatTile title="Active projects" value={String(active)} hint={`of ${projects.length} total`} />
        <StatTile title="At-risk projects" value={String(atRisk)} hint="Need attention" />
        <StatTile title="Average progress" value={`${average}%`} hint="Across all projects" />
        <StatTile
          title="Spent vs budget"
          value={`${formatMoney(spent)} / ${formatMoney(budget)}`}
          hint={`${budget ? Math.round((spent / budget) * 100) : 0}% of budget used`}
        />
      </section>

      <div className="grid-two">
        <Card>
          <CardHeader>
            <CardTitle>
              <h2>Project progress</h2>
            </CardTitle>
            <CardDescription>How far along each project is.</CardDescription>
          </CardHeader>
          <CardContent>
            <ul className="flex flex-col gap-(--density-gap)">
              {projects.map(p => (
                <li key={p.id}>
                  <Progress value={p.progress}>
                    <ProgressLabel>{p.name}</ProgressLabel>
                    <ProgressValue />
                  </Progress>
                </li>
              ))}
            </ul>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>
              <h2>Recent activity</h2>
            </CardTitle>
            <CardDescription>Latest updates from the team.</CardDescription>
          </CardHeader>
          <CardContent>
            <ul className="flex flex-col gap-(--density-gap)">
              {activity.map(item => {
                const member = memberById.get(item.memberId)
                return (
                  <li key={item.id} className="flex items-start gap-3">
                    <Avatar>
                      <AvatarFallback>{member?.initials ?? '?'}</AvatarFallback>
                    </Avatar>
                    <div className="flex min-w-0 flex-col">
                      <p className="text-sm">
                        <span className="font-medium">{member?.name ?? 'Someone'}</span> {item.message}
                      </p>
                      <time dateTime={item.at} className="text-xs text-muted-foreground">
                        {relativeTime(item.at)}
                      </time>
                    </div>
                  </li>
                )
              })}
            </ul>
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
