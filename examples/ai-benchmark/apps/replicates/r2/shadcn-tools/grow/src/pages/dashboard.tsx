import { TriangleAlertIcon } from 'lucide-react'

import { activity, members, type Project } from '@/data'
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert'
import { Avatar, AvatarFallback } from '@/components/ui/avatar'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Progress } from '@/components/ui/progress'
import { formatMoney, relativeTime, statusLabels } from '@/lib/format'
import { PageHeading, cardDensity, stackGap } from '@/components/page-heading'

function StatTile({ label, value, hint }: { label: string; value: string; hint: string }) {
  return (
    <Card size="sm" className={cardDensity}>
      <CardHeader>
        <CardDescription>{label}</CardDescription>
        <CardTitle className="text-2xl font-semibold tabular-nums">{value}</CardTitle>
      </CardHeader>
      <CardContent className="text-muted-foreground">{hint}</CardContent>
    </Card>
  )
}

export function DashboardPage({ projects }: { projects: Project[] }) {
  const active = projects.filter(p => p.status === 'active').length
  const atRisk = projects.filter(p => p.status === 'at-risk').length
  const average = projects.length
    ? Math.round(projects.reduce((sum, p) => sum + p.progress, 0) / projects.length)
    : 0
  const spent = projects.reduce((sum, p) => sum + p.spent, 0)
  const budget = projects.reduce((sum, p) => sum + p.budget, 0)
  const overBudget = projects.filter(p => p.spent > p.budget)
  const memberById = new Map(members.map(m => [m.id, m]))
  const now = Date.now()

  return (
    <div className={stackGap}>
      <PageHeading title="Dashboard" description="A snapshot of how your projects are doing." />

      {overBudget.length > 0 && (
        <Alert variant="destructive">
          <TriangleAlertIcon aria-hidden="true" />
          <AlertTitle>
            {overBudget.length === 1 ? '1 project is' : `${overBudget.length} projects are`} over budget
          </AlertTitle>
          <AlertDescription>
            <ul className="flex flex-col gap-1">
              {overBudget.map(p => (
                <li key={p.id}>
                  <span className="font-medium text-foreground">{p.name}</span>: spent {formatMoney(p.spent)} of{' '}
                  {formatMoney(p.budget)} budget ({formatMoney(p.spent - p.budget)} over)
                </li>
              ))}
            </ul>
          </AlertDescription>
        </Alert>
      )}

      <section aria-label="Key figures" className="grid grid-cols-1 gap-4 min-[500px]:grid-cols-2 lg:grid-cols-4 in-data-[density=compact]:gap-2">
        <StatTile label="Active projects" value={String(active)} hint={`of ${projects.length} total`} />
        <StatTile label="At-risk projects" value={String(atRisk)} hint="Need attention" />
        <StatTile label="Average progress" value={`${average}%`} hint="Across all projects" />
        <StatTile
          label="Spent vs budget"
          value={`${formatMoney(spent)}`}
          hint={`of ${formatMoney(budget)} budget`}
        />
      </section>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2 in-data-[density=compact]:gap-3">
        <Card className={cardDensity}>
          <CardHeader>
            <CardTitle>
              <h2>Project progress</h2>
            </CardTitle>
            <CardDescription>Completion across every project.</CardDescription>
          </CardHeader>
          <CardContent>
            <ul className="flex flex-col gap-4 in-data-[density=compact]:gap-2">
              {projects.map(p => (
                <li key={p.id} className="flex flex-col gap-1.5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="min-w-0 truncate font-medium">{p.name}</span>
                    <span className="shrink-0 text-muted-foreground tabular-nums">{p.progress}%</span>
                  </div>
                  <Progress value={p.progress} aria-label={`${p.name} progress`} className="[&_[data-slot=progress-track]]:h-2" />
                  <span className="sr-only">{statusLabels[p.status]}</span>
                </li>
              ))}
            </ul>
            {projects.length === 0 && <p className="text-muted-foreground">No projects yet.</p>}
          </CardContent>
        </Card>

        <Card className={cardDensity}>
          <CardHeader>
            <CardTitle>
              <h2>Recent activity</h2>
            </CardTitle>
            <CardDescription>What the team has been up to.</CardDescription>
          </CardHeader>
          <CardContent>
            <ul className="flex flex-col gap-4 in-data-[density=compact]:gap-2">
              {activity.map(item => {
                const member = memberById.get(item.memberId)
                return (
                  <li key={item.id} className="flex items-start gap-3">
                    <Avatar>
                      <AvatarFallback>{member?.initials ?? '?'}</AvatarFallback>
                    </Avatar>
                    <div className="flex min-w-0 flex-col">
                      <p>
                        <span className="font-medium">{member?.name ?? 'Someone'}</span> {item.message}
                      </p>
                      <time dateTime={item.at} className="text-muted-foreground">
                        {relativeTime(item.at, now)}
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
