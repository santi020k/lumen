import { Alert, Avatar, Card, CardContent, CardHeader, CardTitle, Progress, Stat } from '@santi020k/lumen-react'
import { activity, members, type Project } from '../data'
import { formatMoney, relativeTime } from '../lib'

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
                {p.name}: {formatMoney(p.spent)} spent of {formatMoney(p.budget)} budget
              </li>
            ))}
          </ul>
        </Alert>
      )}

      <section aria-label="Key figures" className="stat-grid">
        <Stat label="Active projects" value={String(active)} />
        <Stat label="At-risk projects" value={String(atRisk)} tone={atRisk > 0 ? 'warning' : 'default'} />
        <Stat label="Average progress" value={`${avg}%`} />
        <Stat label="Spent vs budget" value={`${formatMoney(spent)} / ${formatMoney(budget)}`} />
      </section>

      <div className="two-col">
        <Card as="section" aria-labelledby="progress-title">
          <CardHeader>
            <CardTitle as="h2" id="progress-title">Project progress</CardTitle>
          </CardHeader>
          <CardContent>
            <ul className="list">
              {projects.map(p => (
                <li key={p.id} className="list-row">
                  <div className="list-row-head">
                    <span>{p.name}</span>
                    <span className="muted">{p.progress}%</span>
                  </div>
                  <Progress value={p.progress} max={100} aria-label={`${p.name} progress`} />
                </li>
              ))}
            </ul>
          </CardContent>
        </Card>

        <Card as="section" aria-labelledby="activity-title">
          <CardHeader>
            <CardTitle as="h2" id="activity-title">Recent activity</CardTitle>
          </CardHeader>
          <CardContent>
            <ul className="list">
              {activity.map(a => {
                const member = members.find(m => m.id === a.memberId)
                return (
                  <li key={a.id} className="activity-row">
                    <Avatar alt={member?.name ?? 'Unknown member'} fallback={member?.initials ?? '?'} />
                    <p>
                      <strong>{member?.name ?? 'Someone'}</strong> {a.message}
                      <br />
                      <time className="muted" dateTime={a.at}>{relativeTime(a.at)}</time>
                    </p>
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
