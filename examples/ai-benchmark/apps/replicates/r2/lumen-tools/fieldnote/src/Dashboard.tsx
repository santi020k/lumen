import {
  Alert,
  Avatar,
  Badge,
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  FormattedDate,
  Progress,
  Stat
} from '@santi020k/lumen-react'
import { activity, members, type Project } from './data'
import { formatMoney, relativeTime, statusLabels, statusTones } from './util'

export function Dashboard({ projects }: { projects: Project[] }) {
  const active = projects.filter(p => p.status === 'active').length
  const atRisk = projects.filter(p => p.status === 'at-risk').length
  const avg = projects.length ? Math.round(projects.reduce((s, p) => s + p.progress, 0) / projects.length) : 0
  const spent = projects.reduce((s, p) => s + p.spent, 0)
  const budget = projects.reduce((s, p) => s + p.budget, 0)
  const over = projects.filter(p => p.spent > p.budget)
  const now = Date.now()

  return (
    <>
      <h2 className="page-title">Dashboard</h2>

      {over.length > 0 && (
        <Alert variant="warning" aria-labelledby="over-budget-title">
          <strong id="over-budget-title">
            {over.length === 1 ? '1 project is' : `${over.length} projects are`} over budget
          </strong>
          <ul className="warning-list">
            {over.map(p => (
              <li key={p.id}>
                {p.name}: {formatMoney(p.spent)} spent of {formatMoney(p.budget)} budget
              </li>
            ))}
          </ul>
        </Alert>
      )}

      <section className="stat-grid" aria-label="Key figures">
        <Stat label="Active projects" value={String(active)} />
        <Stat label="At-risk projects" value={String(atRisk)} />
        <Stat label="Average progress" value={`${avg}%`} />
        <Stat label="Spent vs budget" value={`${formatMoney(spent)} / ${formatMoney(budget)}`} />
      </section>

      <div className="dash-columns">
        <Card as="section" aria-labelledby="progress-title">
          <CardHeader>
            <CardTitle as="h3" id="progress-title">Project progress</CardTitle>
          </CardHeader>
          <CardContent>
            <ul className="plain-list">
              {projects.map(p => (
                <li key={p.id} className="progress-row">
                  <div className="progress-row-head">
                    <span>{p.name}</span>
                    <Badge variant={statusTones[p.status]}>{statusLabels[p.status]}</Badge>
                  </div>
                  <Progress value={p.progress} max={100} aria-label={`${p.name} progress, ${p.progress}%`} />
                </li>
              ))}
            </ul>
          </CardContent>
        </Card>

        <Card as="section" aria-labelledby="activity-title">
          <CardHeader>
            <CardTitle as="h3" id="activity-title">Recent activity</CardTitle>
          </CardHeader>
          <CardContent>
            <ul className="plain-list">
              {activity.map(a => {
                const member = members.find(m => m.id === a.memberId)

                return (
                  <li key={a.id} className="activity-item">
                    <Avatar alt={member?.name ?? 'Unknown member'} fallback={member?.initials ?? '?'} />
                    <span className="activity-text">
                      <span>
                        <strong>{member?.name ?? 'Someone'}</strong> {a.message}
                      </span>
                      <FormattedDate className="muted" dateTime={a.at}>{relativeTime(a.at, now)}</FormattedDate>
                    </span>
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
