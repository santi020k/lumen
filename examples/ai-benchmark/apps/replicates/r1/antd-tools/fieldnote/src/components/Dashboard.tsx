import { Alert, Avatar, Card, Listy, Progress, Statistic, Typography, theme } from 'antd'
import { activity, members, type Activity, type Project } from '../data'
import { formatMoney, isOverBudget, relativeTime } from '../lib'

const { Title, Text } = Typography

interface Props {
  projects: Project[]
}

export function Dashboard({ projects }: Props) {
  const { token } = theme.useToken()
  const active = projects.filter((p) => p.status === 'active').length
  const atRisk = projects.filter((p) => p.status === 'at-risk').length
  const avg = projects.length ? Math.round(projects.reduce((s, p) => s + p.progress, 0) / projects.length) : 0
  const spent = projects.reduce((s, p) => s + p.spent, 0)
  const budget = projects.reduce((s, p) => s + p.budget, 0)
  const over = projects.filter(isOverBudget)
  const now = Date.now()

  return (
    <div className="page">
      <Title level={1} className="page-title">Dashboard</Title>

      {over.length > 0 && (
        <Alert
          type="warning"
          showIcon
          title={`${over.length} ${over.length === 1 ? 'project is' : 'projects are'} over budget`}
          description={
            <ul style={{ margin: 0, paddingInlineStart: 20 }}>
              {over.map((p) => (
                <li key={p.id}>
                  {p.name}: {formatMoney(p.spent)} spent of {formatMoney(p.budget)} budget ({formatMoney(p.spent - p.budget)} over)
                </li>
              ))}
            </ul>
          }
        />
      )}

      <section className="stat-grid" aria-label="Key figures">
        <Card><Statistic title="Active projects" value={active} /></Card>
        <Card><Statistic title="At-risk projects" value={atRisk} /></Card>
        <Card><Statistic title="Average progress" value={avg} suffix="%" /></Card>
        <Card>
          <Statistic title="Spent vs budget" value={formatMoney(spent)} suffix={`/ ${formatMoney(budget)}`} />
        </Card>
      </section>

      <div className="two-col">
        <section aria-label="Project progress">
          <Card title="Project progress">
            <Listy<Project>
              items={projects}
              rowKey="id"
              itemRender={(p) => (
                <div className="list-row">
                  <div className="progress-row">
                    <div className="meta">
                      <Text strong>{p.name}</Text>
                      <Text type="secondary">{p.progress}%</Text>
                    </div>
                    <Progress
                      percent={p.progress}
                      showInfo={false}
                      aria-label={`${p.name} progress`}
                      status={p.status === 'at-risk' ? 'exception' : p.progress === 100 ? 'success' : 'normal'}
                    />
                  </div>
                </div>
              )}
            />
          </Card>
        </section>

        <section aria-label="Recent activity">
          <Card title="Recent activity">
            <Listy<Activity>
              items={activity}
              rowKey="id"
              itemRender={(a) => {
                const m = members.find((x) => x.id === a.memberId)
                return (
                  <div className="list-row activity-row">
                    <Avatar aria-label={m?.name} style={{ background: token.colorFillSecondary, color: token.colorText, flex: 'none' }}>
                      {m?.initials ?? '?'}
                    </Avatar>
                    <div className="activity-text">
                      <div><strong>{m?.name ?? 'Someone'}</strong> {a.message}</div>
                      <Text type="secondary"><time dateTime={a.at}>{relativeTime(a.at, now)}</time></Text>
                    </div>
                  </div>
                )
              }}
            />
          </Card>
        </section>
      </div>
    </div>
  )
}
