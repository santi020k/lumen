import { Alert, Avatar, Card, Col, Flex, List, Progress, Row, Statistic, theme, Typography } from 'antd'
import { activity, members } from '../data'
import type { Project } from '../data'
import { formatMoney, memberName, relativeTime } from '../lib'

interface DashboardProps {
  projects: Project[]
}

function CardHeading({ children }: { children: string }) {
  return (
    <Typography.Title level={2} style={{ margin: 0, fontSize: 16 }}>
      {children}
    </Typography.Title>
  )
}

export function Dashboard({ projects }: DashboardProps) {
  const { token } = theme.useToken()
  const active = projects.filter((p) => p.status === 'active').length
  const atRisk = projects.filter((p) => p.status === 'at-risk').length
  const avgProgress = projects.length ? Math.round(projects.reduce((sum, p) => sum + p.progress, 0) / projects.length) : 0
  const spent = projects.reduce((sum, p) => sum + p.spent, 0)
  const budget = projects.reduce((sum, p) => sum + p.budget, 0)
  const overBudget = projects.filter((p) => p.spent > p.budget)

  return (
    <Flex vertical gap="large">
      <Typography.Title level={1} style={{ margin: 0 }}>
        Dashboard
      </Typography.Title>

      {overBudget.length > 0 && (
        <Alert
          type="warning"
          showIcon
          title={`${overBudget.length} ${overBudget.length === 1 ? 'project is' : 'projects are'} over budget`}
          description={
            <ul style={{ margin: 0, paddingInlineStart: 20 }}>
              {overBudget.map((p) => (
                <li key={p.id}>
                  <strong>{p.name}</strong>: spent {formatMoney(p.spent)} of {formatMoney(p.budget)} (over by{' '}
                  {formatMoney(p.spent - p.budget)})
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
              <Statistic title="Active projects" value={active} />
            </Card>
          </Col>
          <Col xs={24} sm={12} xl={6}>
            <Card>
              <Statistic title="At-risk projects" value={atRisk} />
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
                value={formatMoney(spent)}
                suffix={
                  <Typography.Text type="secondary" style={{ fontSize: 14 }}>
                    / {formatMoney(budget)}
                  </Typography.Text>
                }
              />
            </Card>
          </Col>
        </Row>
      </section>

      <Row gutter={[16, 16]}>
        <Col xs={24} lg={12}>
          <Card title={<CardHeading>Project progress</CardHeading>}>
            <List
              dataSource={projects}
              rowKey="id"
              renderItem={(p) => (
                <List.Item>
                  <Flex vertical gap="small" style={{ width: '100%' }}>
                    <Flex justify="space-between" gap="small" wrap>
                      <Typography.Text strong className="break">
                        {p.name}
                      </Typography.Text>
                      <Typography.Text type="secondary">{memberName(members, p.ownerId)}</Typography.Text>
                    </Flex>
                    <Progress
                      percent={p.progress}
                      aria-label={`${p.name} progress`}
                      status={p.status === 'at-risk' ? 'exception' : p.progress === 100 ? 'success' : 'normal'}
                    />
                  </Flex>
                </List.Item>
              )}
            />
          </Card>
        </Col>
        <Col xs={24} lg={12}>
          <Card title={<CardHeading>Recent activity</CardHeading>}>
            <List
              dataSource={activity}
              rowKey="id"
              renderItem={(item) => {
                const member = members.find((m) => m.id === item.memberId)
                return (
                  <List.Item>
                    <List.Item.Meta
                      avatar={
                        <Avatar
                          aria-hidden="true"
                          style={{ background: token.colorPrimaryBg, color: token.colorPrimaryText }}
                        >
                          {member?.initials ?? '?'}
                        </Avatar>
                      }
                      title={
                        <span className="break">
                          {member?.name ?? 'Unknown'} {item.message}
                        </span>
                      }
                      description={<time dateTime={item.at}>{relativeTime(item.at)}</time>}
                    />
                  </List.Item>
                )
              }}
            />
          </Card>
        </Col>
      </Row>
    </Flex>
  )
}
