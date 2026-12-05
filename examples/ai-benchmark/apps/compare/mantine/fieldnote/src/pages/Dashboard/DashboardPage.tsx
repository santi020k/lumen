import { Alert, Group, List, Paper, SimpleGrid, Stat, Text, Title, VisuallyHidden } from '@mantine/core'
import { useMemo } from 'react'
import { type Project, activity, members } from '../../data'
import { IconAlertTriangle } from '../../components/icons'
import { PageHeader } from '../../components/PageHeader/PageHeader'
import { MemberAvatar, ProjectProgress, StatusBadge } from '../../components/shared'
import { formatCurrency, formatDateTime, formatRelativeTime } from '../../lib/format'
import classes from './DashboardPage.module.css'

const memberById = new Map(members.map((member) => [member.id, member]))

export function DashboardPage({ projects }: { projects: Project[] }) {
  const summary = useMemo(() => {
    const totalBudget = projects.reduce((sum, project) => sum + project.budget, 0)
    const totalSpent = projects.reduce((sum, project) => sum + project.spent, 0)
    const averageProgress =
      projects.length === 0 ? 0 : projects.reduce((sum, project) => sum + project.progress, 0) / projects.length

    return {
      active: projects.filter((project) => project.status === 'active').length,
      atRisk: projects.filter((project) => project.status === 'at-risk').length,
      averageProgress: Math.round(averageProgress),
      totalBudget,
      totalSpent,
      spentShare: totalBudget === 0 ? 0 : Math.round((totalSpent / totalBudget) * 100),
      overBudget: projects.filter((project) => project.spent > project.budget)
    }
  }, [projects])

  const recentActivity = useMemo(
    () => [...activity].sort((a, b) => new Date(b.at).getTime() - new Date(a.at).getTime()),
    []
  )

  return (
    <>
      <PageHeader title="Dashboard" description="How your projects are tracking this week." />

      {summary.overBudget.length > 0 && (
        <Alert
          variant="filled"
          color="yellow"
          autoContrast
          icon={<IconAlertTriangle />}
          title={
            summary.overBudget.length === 1
              ? '1 project is over budget'
              : `${summary.overBudget.length} projects are over budget`
          }
          mb="lg"
        >
          <List size="sm" spacing={4}>
            {summary.overBudget.map((project) => (
              <List.Item key={project.id}>
                <strong>{project.name}</strong>: {formatCurrency(project.spent)} spent of{' '}
                {formatCurrency(project.budget)} ({formatCurrency(project.spent - project.budget)} over)
              </List.Item>
            ))}
          </List>
        </Alert>
      )}

      <section aria-labelledby="stats-heading">
        <VisuallyHidden component="h2" id="stats-heading">
          Summary
        </VisuallyHidden>
        <SimpleGrid cols={{ base: 1, xs: 2, lg: 4 }} spacing="md">
          <Paper withBorder p="lg">
            <Stat label="Active projects" value={summary.active} />
            <Text size="xs" mt="xs">
              of {projects.length} projects in total
            </Text>
          </Paper>
          <Paper withBorder p="lg">
            <Stat label="At-risk projects" value={summary.atRisk} />
            <Text size="xs" mt="xs">
              {summary.atRisk === 0 ? 'Nothing needs attention' : 'Need attention this week'}
            </Text>
          </Paper>
          <Paper withBorder p="lg">
            <Stat label="Average progress" value={summary.averageProgress} suffix="%" />
            <Text size="xs" mt="xs">
              across all projects
            </Text>
          </Paper>
          <Paper withBorder p="lg">
            <Stat label="Spent vs budget" value={summary.totalSpent} prefix="$" thousandSeparator="," />
            <Text size="xs" mt="xs">
              of {formatCurrency(summary.totalBudget)} budget ({summary.spentShare}% used)
            </Text>
          </Paper>
        </SimpleGrid>
      </section>

      <div className={classes.columns}>
        <Paper withBorder p="lg" component="section" aria-labelledby="progress-heading">
          <Title order={2} size="h4" id="progress-heading" mb="md">
            Project progress
          </Title>
          {projects.length === 0 ? (
            <Text size="sm">No projects yet.</Text>
          ) : (
            <ul className={classes.list}>
              {projects.map((project) => (
                <li key={project.id} className={classes.progressItem}>
                  <Group justify="space-between" gap="xs" wrap="nowrap" mb={6}>
                    <Group gap="xs" wrap="nowrap" className={classes.grow}>
                      <Text size="sm" fw={500} truncate>
                        {project.name}
                      </Text>
                      <StatusBadge status={project.status} />
                    </Group>
                    <Text size="sm" className={classes.value}>
                      {project.progress}%
                    </Text>
                  </Group>
                  <ProjectProgress value={project.progress} label={`${project.name} progress`} />
                </li>
              ))}
            </ul>
          )}
        </Paper>

        <Paper withBorder p="lg" component="section" aria-labelledby="activity-heading">
          <Title order={2} size="h4" id="activity-heading" mb="md">
            Recent activity
          </Title>
          <ul className={classes.list}>
            {recentActivity.map((item) => {
              const member = memberById.get(item.memberId)
              return (
                <li key={item.id} className={classes.activityItem}>
                  <MemberAvatar member={member} />
                  <div className={classes.grow}>
                    <Text size="sm">
                      <Text span inherit fw={600} c="var(--mantine-color-bright)">
                        {member?.name ?? 'Someone'}
                      </Text>{' '}
                      {item.message}
                    </Text>
                    <Text size="xs" component="time" dateTime={item.at} title={formatDateTime(item.at)}>
                      {formatRelativeTime(item.at)}
                    </Text>
                  </div>
                </li>
              )
            })}
          </ul>
        </Paper>
      </div>
    </>
  )
}
