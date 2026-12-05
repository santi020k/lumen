import { Alert, Avatar, Badge, Card, CardContent, CardHeader, CardTitle, Progress, Stat } from '@santi020k/lumen-react'
import { activity, members, type Project } from '../data'
import { formatMoney, memberName, relativeTime, statusLabels, statusVariant } from '../format'

export function Dashboard({ projects }: { projects: Project[] }) {
  const active = projects.filter(p => p.status === 'active').length
  const atRisk = projects.filter(p => p.status === 'at-risk').length
  const avg = projects.length ? Math.round(projects.reduce((s, p) => s + p.progress, 0) / projects.length) : 0
  const spent = projects.reduce((s, p) => s + p.spent, 0)
  const budget = projects.reduce((s, p) => s + p.budget, 0)
  const over = projects.filter(p => p.spent > p.budget)

  return (
    <>
      <h1>Dashboard</h1>
      {over.length > 0 && (
        <Alert variant="warning">
          <strong>
            {over.length} {over.length === 1 ? 'project is' : 'projects are'} over budget
          </strong>
          <ul className="warn-list">
            {over.map(p => (
              <li key={p.id}>
                {p.name}: {formatMoney(p.spent)} spent of {formatMoney(p.budget)}
              </li>
            ))}
          </ul>
        </Alert>
      )}
      <section aria-label="Key figures" className="stat-grid">
        <Stat label="Active projects" value={String(active)} />
        <Stat label="At-risk projects" value={String(atRisk)} />
        <Stat label="Average progress" value={`${avg}%`} />
        <Stat label="Spent vs budget" value={`${formatMoney(spent)} / ${formatMoney(budget)}`} />
      </section>
      <div className="dash-grid">
        <Card as="section">
          <CardHeader>
            <CardTitle as="h2">Project progress</CardTitle>
          </CardHeader>
          <CardContent>
            <ul className="plain-list">
              {projects.map(p => (
                <li key={p.id} className="progress-row">
                  <div className="row-head">
                    <span>{p.name}</span>
                    <span>
                      <Badge variant={statusVariant[p.status]}>{statusLabels[p.status]}</Badge> {p.progress}%
                    </span>
                  </div>
                  <Progress value={p.progress} max={100} aria-label={`${p.name} progress`} />
                </li>
              ))}
            </ul>
          </CardContent>
        </Card>
        <Card as="section">
          <CardHeader>
            <CardTitle as="h2">Recent activity</CardTitle>
          </CardHeader>
          <CardContent>
            <ul className="plain-list">
              {activity.map(a => {
                const m = members.find(x => x.id === a.memberId)
                return (
                  <li key={a.id} className="activity-item">
                    <Avatar fallback={m?.initials ?? '?'} alt="" />
                    <div>
                      <p>
                        <strong>{memberName(members, a.memberId)}</strong> {a.message}
                      </p>
                      <p className="muted">
                        <time dateTime={a.at}>{relativeTime(a.at)}</time>
                      </p>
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
