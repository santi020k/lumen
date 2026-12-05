import { TriangleAlertIcon } from 'lucide-react'
import { activity, members, type Project } from '@/data'
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert'
import { Avatar, AvatarFallback } from '@/components/ui/avatar'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Progress, ProgressLabel, ProgressValue } from '@/components/ui/progress'
import { formatCompactCurrency, formatCurrency, formatRelative } from '@/lib/format'
import { usePreferences } from '@/lib/preferences'

export function Dashboard({ projects }: { projects: Project[] }) {
  const { density } = usePreferences()
  const cardSize = density === 'compact' ? 'sm' : 'default'
  const active = projects.filter((p) => p.status === 'active').length
  const atRisk = projects.filter((p) => p.status === 'at-risk').length
  const avg = projects.length ? Math.round(projects.reduce((sum, p) => sum + p.progress, 0) / projects.length) : 0
  const spent = projects.reduce((sum, p) => sum + p.spent, 0)
  const budget = projects.reduce((sum, p) => sum + p.budget, 0)
  const overBudget = projects.filter((p) => p.spent > p.budget)

  const stats = [
    { label: 'Active projects', value: String(active), hint: `of ${projects.length} total` },
    { label: 'At-risk projects', value: String(atRisk), hint: 'need attention' },
    { label: 'Average progress', value: `${avg}%`, hint: 'across all projects' },
    { label: 'Spent vs budget', value: `${formatCompactCurrency(spent)} / ${formatCompactCurrency(budget)}`, hint: `${budget ? Math.round((spent / budget) * 100) : 0}% of budget used` }
  ]
  const now = Date.now()

  return (
    <>
      <h1 className="text-2xl font-semibold tracking-tight">Dashboard</h1>

      {overBudget.length > 0 && (
        <Alert variant="destructive">
          <TriangleAlertIcon />
          <AlertTitle>
            {overBudget.length} {overBudget.length === 1 ? 'project is' : 'projects are'} over budget
          </AlertTitle>
          <AlertDescription>
            <ul className="flex flex-col gap-0.5">
              {overBudget.map((p) => (
                <li key={p.id}>
                  <strong>{p.name}</strong>: {formatCurrency(p.spent)} spent of {formatCurrency(p.budget)} budget (
                  {formatCurrency(p.spent - p.budget)} over)
                </li>
              ))}
            </ul>
          </AlertDescription>
        </Alert>
      )}

      <section aria-label="Key figures" className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {stats.map((stat) => (
          <Card key={stat.label} size={cardSize}>
            <CardHeader>
              <CardDescription>{stat.label}</CardDescription>
              <CardTitle className="text-2xl tabular-nums">{stat.value}</CardTitle>
              <CardDescription>{stat.hint}</CardDescription>
            </CardHeader>
          </Card>
        ))}
      </section>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <Card size={cardSize}>
          <CardHeader>
            <CardTitle>
              <h2>Project progress</h2>
            </CardTitle>
            <CardDescription>How far along each project is.</CardDescription>
          </CardHeader>
          <CardContent>
            <ul className="flex flex-col gap-4">
              {projects.map((p) => (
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

        <Card size={cardSize}>
          <CardHeader>
            <CardTitle>
              <h2>Recent activity</h2>
            </CardTitle>
            <CardDescription>Latest updates from the team.</CardDescription>
          </CardHeader>
          <CardContent>
            <ul className="flex flex-col gap-4">
              {activity.map((a) => {
                const member = members.find((m) => m.id === a.memberId)
                return (
                  <li key={a.id} className="flex items-start gap-3">
                    <Avatar>
                      <AvatarFallback>{member?.initials ?? '?'}</AvatarFallback>
                    </Avatar>
                    <div className="flex min-w-0 flex-col">
                      <p>
                        <span className="font-medium">{member?.name ?? 'Someone'}</span> {a.message}
                      </p>
                      <time dateTime={a.at} className="text-xs text-muted-foreground">
                        {formatRelative(a.at, now)}
                      </time>
                    </div>
                  </li>
                )
              })}
            </ul>
          </CardContent>
        </Card>
      </div>
    </>
  )
}
