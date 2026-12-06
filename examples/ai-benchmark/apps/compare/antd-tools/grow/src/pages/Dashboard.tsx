import { useMemo } from 'react'
import { Alert, Card, Col, Flex, Listy, Progress, Row, Statistic, Typography } from 'antd'
import type { Activity, Member, Project } from '../data'
import type { Density } from '../theme'
import { MemberAvatar } from '../components/MemberAvatar'
import { PageHeader, SectionTitle } from '../components/PageHeader'
import { STATUS_META, formatAbsolute, formatCurrency, formatRelative } from '../utils'

interface DashboardProps {
  projects: Project[]
  activity: Activity[]
  members: Member[]
  density: Density
}

export function Dashboard({ projects, activity, members, density }: DashboardProps) {
  const gutter = density === 'compact' ? 12 : 24
  const memberById = useMemo(() => new Map(members.map((m) => [m.id, m])), [members])

  const stats = useMemo(() => {
    const active = projects.filter((p) => p.status === 'active').length
    const atRisk = projects.filter((p) => p.status === 'at-risk').length
    const avgProgress = projects.length
      ? Math.round(projects.reduce((sum, p) => sum + p.progress, 0) / projects.length)
      : 0
    const spent = projects.reduce((sum, p) => sum + p.spent, 0)
    const budget = projects.reduce((sum, p) => sum + p.budget, 0)
    return { active, atRisk, avgProgress, spent, budget }
  }, [projects])

  const overBudget = projects.filter((p) => p.spent > p.budget)
  const spentPercent = stats.budget > 0 ? Math.round((stats.spent / stats.budget) * 100) : 0
  const recent = activity.slice(0, 8)

  return (
    <div className="page">
      <PageHeader title="Dashboard" description="A snapshot of every project the team is tracking." />

      {overBudget.length > 0 && (
        <Alert
          type="warning"
          showIcon
          title={`${overBudget.length} ${overBudget.length === 1 ? 'project is' : 'projects are'} over budget`}
          description={
            <ul className="plain-list">
              {overBudget.map((p) => (
                <li key={p.id}>
                  <Typography.Text strong>{p.name}</Typography.Text>
                  {' — '}
                  spent {formatCurrency(p.spent)} of {formatCurrency(p.budget)} ({formatCurrency(p.spent - p.budget)} over)
                </li>
              ))}
            </ul>
          }
        />
      )}

      <section aria-labelledby="stats-heading">
        <h2 id="stats-heading" className="sr-only">Key figures</h2>
        <Row gutter={[gutter, gutter]}>
          <Col xs={24} sm={12} xl={6}>
            <Card className="stat-card">
              <Statistic title="Active projects" value={stats.active} />
            </Card>
          </Col>
          <Col xs={24} sm={12} xl={6}>
            <Card className="stat-card">
              <Statistic title="At-risk projects" value={stats.atRisk} />
            </Card>
          </Col>
          <Col xs={24} sm={12} xl={6}>
            <Card className="stat-card">
              <Statistic title="Average progress" value={stats.avgProgress} suffix="%" />
            </Card>
          </Col>
          <Col xs={24} sm={12} xl={6}>
            <Card className="stat-card">
              <Statistic
                title="Total spent vs budget"
                value={formatCurrency(stats.spent)}
                suffix={<Typography.Text type="secondary">/ {formatCurrency(stats.budget)}</Typography.Text>}
              />
              <Progress
                percent={Math.min(spentPercent, 100)}
                status={spentPercent > 100 ? 'exception' : 'normal'}
                format={() => `${spentPercent}%`}
                size="small"
                aria-label={`${spentPercent}% of total budget spent`}
              />
            </Card>
          </Col>
        </Row>
      </section>

      <Row gutter={[gutter, gutter]}>
        <Col xs={24} lg={14}>
          <Card title={<SectionTitle id="progress-heading">Project progress</SectionTitle>}>
            {projects.length === 0 ? (
              <Typography.Text type="secondary">No projects yet.</Typography.Text>
            ) : (
              <div role="list" aria-labelledby="progress-heading">
                <Listy<Project>
                  items={projects}
                  rowKey="id"
                  rowHoverable={false}
                  itemRender={(p) => (
                    <div role="listitem" className="progress-row">
                      <Flex justify="space-between" gap="small" wrap>
                        <Typography.Text strong>{p.name}</Typography.Text>
                        <Typography.Text type="secondary">{STATUS_META[p.status].label}</Typography.Text>
                      </Flex>
                      <Progress
                        percent={p.progress}
                        status={p.progress >= 100 ? 'success' : 'normal'}
                        format={(percent) => `${percent ?? 0}%`}
                        aria-label={`${p.name} progress`}
                      />
                    </div>
                  )}
                />
              </div>
            )}
          </Card>
        </Col>
        <Col xs={24} lg={10}>
          <Card title={<SectionTitle id="activity-heading">Recent activity</SectionTitle>}>
            {recent.length === 0 ? (
              <Typography.Text type="secondary">No activity yet.</Typography.Text>
            ) : (
              <div role="list" aria-labelledby="activity-heading">
                <Listy<Activity>
                  items={recent}
                  rowKey="id"
                  rowHoverable={false}
                  itemRender={(a) => {
                    const member = memberById.get(a.memberId)
                    return (
                      <Flex role="listitem" gap="middle" align="flex-start" className="activity-row">
                        <MemberAvatar member={member} />
                        <Flex vertical flex="auto" style={{ minWidth: 0 }}>
                          <Typography.Text>
                            <Typography.Text strong>{member?.name ?? 'Someone'}</Typography.Text> {a.message}
                          </Typography.Text>
                          <Typography.Text type="secondary">
                            <time dateTime={a.at} title={formatAbsolute(a.at)}>
                              {formatRelative(a.at)}
                            </time>
                          </Typography.Text>
                        </Flex>
                      </Flex>
                    )
                  }}
                />
              </div>
            )}
          </Card>
        </Col>
      </Row>
    </div>
  )
}
