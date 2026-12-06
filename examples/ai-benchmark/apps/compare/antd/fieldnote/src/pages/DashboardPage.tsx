import { useMemo } from 'react'
import { Alert, Button, Card, Col, Flex, Listy, Progress, Row, Statistic, Typography, theme } from 'antd'
import type { Activity, Member, Project } from '../data'
import { MemberAvatar, PageHeader, StatusBadge } from '../components/common'
import type { Route } from '../hooks'
import { formatCompactCurrency, formatCurrency, formatDateTime, formatRelativeTime } from '../lib/format'

interface DashboardPageProps {
  projects: Project[]
  members: Member[]
  activity: Activity[]
  onNavigate: (route: Route) => void
}

const CardTitle = ({ id, children }: { id: string; children: string }) => (
  <Typography.Title level={2} id={id} className="fn-flush">
    {children}
  </Typography.Title>
)

export function DashboardPage({ projects, members, activity, onNavigate }: DashboardPageProps) {
  const { token } = theme.useToken()

  const stats = useMemo(() => {
    const totalBudget = projects.reduce((sum, project) => sum + project.budget, 0)
    const totalSpent = projects.reduce((sum, project) => sum + project.spent, 0)
    return {
      active: projects.filter((project) => project.status === 'active').length,
      atRisk: projects.filter((project) => project.status === 'at-risk').length,
      averageProgress: projects.length
        ? Math.round(projects.reduce((sum, project) => sum + project.progress, 0) / projects.length)
        : 0,
      totalBudget,
      totalSpent,
      budgetUsed: totalBudget > 0 ? Math.round((totalSpent / totalBudget) * 100) : 0
    }
  }, [projects])

  const overBudget = projects.filter((project) => project.spent > project.budget)
  const memberById = useMemo(() => new Map(members.map((member) => [member.id, member])), [members])
  const recentActivity = useMemo(
    () => [...activity].sort((a, b) => new Date(b.at).getTime() - new Date(a.at).getTime()),
    [activity]
  )
  const now = Date.now()
  const gutter: [number, number] = [token.margin, token.margin]

  return (
    <>
      <PageHeader
        title="Dashboard"
        description="A snapshot of delivery, budget and team activity across every project."
        extra={<Button onClick={() => onNavigate('projects')}>View all projects</Button>}
      />

      {overBudget.length > 0 && (
        <Alert
          className="fn-section"
          type="warning"
          showIcon
          title={
            overBudget.length === 1
              ? '1 project has spent more than its budget'
              : `${overBudget.length} projects have spent more than their budget`
          }
          description={
            <ul className="fn-plain-list">
              {overBudget.map((project) => (
                <li key={project.id}>
                  <Typography.Text strong>{project.name}</Typography.Text>: {formatCurrency(project.spent)} spent of{' '}
                  {formatCurrency(project.budget)} ({formatCurrency(project.spent - project.budget)} over)
                </li>
              ))}
            </ul>
          }
        />
      )}

      <section className="fn-section" aria-labelledby="metrics-heading">
        <Typography.Title level={2} id="metrics-heading" className="fn-visually-hidden">
          Key metrics
        </Typography.Title>
        <Row gutter={gutter}>
          <Col xs={24} sm={12} xl={6}>
            <Card className="fn-stat-card">
              <Statistic title="Active projects" value={stats.active} suffix={`of ${projects.length}`} />
            </Card>
          </Col>
          <Col xs={24} sm={12} xl={6}>
            <Card className="fn-stat-card">
              <Statistic title="At-risk projects" value={stats.atRisk} suffix={stats.atRisk === 1 ? 'project' : 'projects'} />
            </Card>
          </Col>
          <Col xs={24} sm={12} xl={6}>
            <Card className="fn-stat-card">
              <Statistic title="Average progress" value={stats.averageProgress} suffix="%" />
              <Progress
                percent={stats.averageProgress}
                showInfo={false}
                size="small"
                aria-label="Average progress across projects"
              />
            </Card>
          </Col>
          <Col xs={24} sm={12} xl={6}>
            <Card className="fn-stat-card">
              <Statistic
                title="Total spent vs budget"
                value={stats.totalSpent}
                formatter={(value) => formatCompactCurrency(Number(value))}
                suffix={`/ ${formatCompactCurrency(stats.totalBudget)}`}
              />
              <Progress
                percent={Math.min(stats.budgetUsed, 100)}
                status={stats.budgetUsed > 100 ? 'exception' : 'normal'}
                showInfo={false}
                size="small"
                aria-label={`${stats.budgetUsed}% of total budget spent`}
              />
              <Typography.Text type="secondary">{stats.budgetUsed}% of total budget spent</Typography.Text>
            </Card>
          </Col>
        </Row>
      </section>

      <Row gutter={gutter} className="fn-section">
        <Col xs={24} lg={14}>
          <Card
            title={<CardTitle id="progress-heading">Project progress</CardTitle>}
            className="fn-full-height"
            extra={<Typography.Text type="secondary">{projects.length} projects</Typography.Text>}
          >
            {projects.length === 0 ? (
              <Typography.Text type="secondary">No projects yet.</Typography.Text>
            ) : (
              <div role="list" aria-labelledby="progress-heading">
                <Listy<Project>
                  items={projects}
                  rowKey="id"
                  rowHoverable={false}
                  itemRender={(project) => (
                    <div role="listitem" className="fn-list-row">
                      <Flex justify="space-between" align="center" gap="small" wrap>
                        <Typography.Text strong>{project.name}</Typography.Text>
                        <StatusBadge status={project.status} />
                      </Flex>
                      <Progress percent={project.progress} aria-label={`${project.name} progress`} />
                    </div>
                  )}
                />
              </div>
            )}
          </Card>
        </Col>
        <Col xs={24} lg={10}>
          <Card title={<CardTitle id="activity-heading">Recent activity</CardTitle>} className="fn-full-height">
            <div role="list" aria-labelledby="activity-heading">
              <Listy<Activity>
                items={recentActivity}
                rowKey="id"
                rowHoverable={false}
                itemRender={(item) => {
                  const member = memberById.get(item.memberId)
                  return (
                    <div role="listitem" className="fn-list-row">
                      <Flex gap="middle" align="flex-start">
                        <MemberAvatar member={member} />
                        <Flex vertical className="fn-min-0">
                          <Typography.Text>
                            <Typography.Text strong>{member?.name ?? 'Someone'}</Typography.Text> {item.message}
                          </Typography.Text>
                          <Typography.Text type="secondary">
                            <time dateTime={item.at} title={formatDateTime(item.at)}>
                              {formatRelativeTime(item.at, now)}
                            </time>
                          </Typography.Text>
                        </Flex>
                      </Flex>
                    </div>
                  )
                }}
              />
            </div>
          </Card>
        </Col>
      </Row>
    </>
  )
}
