import { Alert, Avatar, Badge, Card, Col, Listy, Progress, Row, Statistic, Typography, theme } from 'antd'
import { activity, members } from './data'
import type { Activity, Project } from './data'
import { formatMoney, relativeTime, statusLabels } from './lib'

const memberById = new Map(members.map(m => [m.id, m]))

export function Dashboard({ projects }: { projects: Project[] }) {
  const { token } = theme.useToken()
  const activeCount = projects.filter(p => p.status === 'active').length
  const atRiskCount = projects.filter(p => p.status === 'at-risk').length
  const avgProgress = projects.length
    ? Math.round(projects.reduce((sum, p) => sum + p.progress, 0) / projects.length)
    : 0
  const totalSpent = projects.reduce((s, p) => s + p.spent, 0)
  const totalBudget = projects.reduce((s, p) => s + p.budget, 0)
  const overBudget = projects.filter(p => p.spent > p.budget)
  const now = Date.now()

  return (
    <div className="page">
      <Typography.Title level={1}>Dashboard</Typography.Title>

      {overBudget.length > 0 && (
        <Alert
          type="warning"
          showIcon
          title={`${overBudget.length} ${overBudget.length === 1 ? 'project is' : 'projects are'} over budget`}
          description={
            <ul className="overbudget-list">
              {overBudget.map(p => (
                <li key={p.id}>
                  <strong>{p.name}</strong>: spent {formatMoney(p.spent)} of {formatMoney(p.budget)} budget (
                  {formatMoney(p.spent - p.budget)} over)
                </li>
              ))}
            </ul>
          }
        />
      )}

      <section aria-label="Key figures">
        <Row gutter={[16, 16]}>
          <Col xs={24} sm={12} xl={6}>
            <Card>
              <Statistic title="Active projects" value={activeCount} />
            </Card>
          </Col>
          <Col xs={24} sm={12} xl={6}>
            <Card>
              <Statistic title="At-risk projects" value={atRiskCount} />
            </Card>
          </Col>
          <Col xs={24} sm={12} xl={6}>
            <Card>
              <Statistic title="Average progress" value={avgProgress} suffix="%" />
            </Card>
          </Col>
          <Col xs={24} sm={12} xl={6}>
            <Card>
              <Statistic
                title="Spent vs budget"
                value={formatMoney(totalSpent)}
                suffix={`/ ${formatMoney(totalBudget)}`}
                styles={{ content: { fontSize: token.fontSizeHeading3 } }}
              />
            </Card>
          </Col>
        </Row>
      </section>

      <Row gutter={[16, 16]}>
        <Col xs={24} lg={12}>
          <Card title={<h2 style={{ margin: 0, font: 'inherit' }}>Project progress</h2>}>
            <Listy<Project>
              items={projects}
              rowKey="id"
              itemRender={p => (
                <div className="progress-row">
                  <div className="head">
                    <Typography.Text strong>{p.name}</Typography.Text>
                    <Badge
                      status={p.status === 'at-risk' ? 'error' : p.status === 'done' ? 'success' : 'processing'}
                      text={statusLabels[p.status]}
                    />
                  </div>
                  <Progress
                    percent={p.progress}
                    size="small"
                    status={p.status === 'at-risk' ? 'exception' : undefined}
                    aria-label={`${p.name} progress`}
                  />
                </div>
              )}
            />
          </Card>
        </Col>
        <Col xs={24} lg={12}>
          <Card title={<h2 style={{ margin: 0, font: 'inherit' }}>Recent activity</h2>}>
            <Listy<Activity>
              items={activity}
              rowKey="id"
              itemRender={a => {
                const m = memberById.get(a.memberId)
                return (
                  <div className="activity-row">
                    <Avatar
                      aria-hidden="true"
                      style={{ background: token.colorPrimary, color: token.colorTextLightSolid, flex: 'none' }}
                    >
                      {m?.initials ?? '?'}
                    </Avatar>
                    <div className="body">
                      <span>
                        <Typography.Text strong>{m?.name ?? 'Someone'}</Typography.Text> {a.message}
                      </span>
                      <Typography.Text type="secondary">
                        <time dateTime={a.at}>{relativeTime(a.at, now)}</time>
                      </Typography.Text>
                    </div>
                  </div>
                )
              }}
            />
          </Card>
        </Col>
      </Row>
    </div>
  )
}
