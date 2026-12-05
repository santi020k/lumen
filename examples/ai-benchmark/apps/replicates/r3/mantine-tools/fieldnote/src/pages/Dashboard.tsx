import { Alert, Avatar, Box, Divider, Group, Paper, Progress, SimpleGrid, Stack, Stat, Text, Title } from '@mantine/core'
import { activity, members } from '../data'
import type { Project } from '../data'
import { PageHeader } from '../components/PageHeader'
import { useSpacing } from '../density'
import { formatCompactMoney, formatMoney, formatRelative } from '../format'
import { WarningIcon } from '../icons'

interface DashboardProps {
  projects: Project[]
  focusHeading: boolean
}

function progressColor(project: Project): string {
  if (project.status === 'at-risk') return 'red.8'
  if (project.status === 'done') return 'green.9'
  return 'indigo.7'
}

export function Dashboard({ projects, focusHeading }: DashboardProps) {
  const space = useSpacing()
  const active = projects.filter((p) => p.status === 'active').length
  const atRisk = projects.filter((p) => p.status === 'at-risk').length
  const average = projects.length ? Math.round(projects.reduce((sum, p) => sum + p.progress, 0) / projects.length) : 0
  const spent = projects.reduce((sum, p) => sum + p.spent, 0)
  const budget = projects.reduce((sum, p) => sum + p.budget, 0)
  const overBudget = projects.filter((p) => p.spent > p.budget)

  return (
    <Stack gap={space.section}>
      <PageHeader title="Dashboard" description="How your projects are doing today." focusOnMount={focusHeading} />

      {overBudget.length > 0 && (
        <Alert
          variant="filled"
          color="yellow"
          autoContrast
          icon={<WarningIcon />}
          title={`${overBudget.length} ${overBudget.length === 1 ? 'project is' : 'projects are'} over budget`}
        >
          <Text component="ul" size="sm" m={0} pl="md">
            {overBudget.map((p) => (
              <li key={p.id}>
                <strong>{p.name}</strong>: {formatMoney(p.spent)} spent of {formatMoney(p.budget)} budget (
                {formatMoney(p.spent - p.budget)} over)
              </li>
            ))}
          </Text>
        </Alert>
      )}

      <SimpleGrid cols={{ base: 1, xs: 2, lg: 4 }} spacing={space.gap} component="section" aria-label="Key figures">
        <Paper withBorder p={space.pad}>
          <Stat label="Active projects" value={active} />
        </Paper>
        <Paper withBorder p={space.pad}>
          <Stat label="At-risk projects" value={atRisk} />
        </Paper>
        <Paper withBorder p={space.pad}>
          <Stat label="Average progress" value={average} suffix="%" />
        </Paper>
        <Paper withBorder p={space.pad}>
          <Stat label="Spent vs budget" value={`${formatCompactMoney(spent)} / ${formatCompactMoney(budget)}`} />
        </Paper>
      </SimpleGrid>

      <SimpleGrid cols={{ base: 1, md: 2 }} spacing={space.gap}>
        <Paper withBorder p={space.pad} component="section" aria-labelledby="progress-heading">
          <Title order={2} size="h4" id="progress-heading" mb={space.row}>
            Project progress
          </Title>
          <Stack component="ul" className="plain-list" gap={space.row}>
            {projects.map((p) => (
              <li key={p.id}>
                <Group justify="space-between" wrap="nowrap" gap="xs" mb={4}>
                  <Text size="sm" fw={500} truncate className="shrinkable">
                    {p.name}
                  </Text>
                  <Text size="sm" className="nowrap">
                    {p.progress}%
                  </Text>
                </Group>
                <Progress value={p.progress} color={progressColor(p)} aria-label={`${p.name} progress`} />
              </li>
            ))}
          </Stack>
        </Paper>

        <Paper withBorder p={space.pad} component="section" aria-labelledby="activity-heading">
          <Title order={2} size="h4" id="activity-heading" mb={space.row}>
            Recent activity
          </Title>
          <Stack component="ul" className="plain-list" gap={0}>
            {activity.map((a, index) => {
              const member = members.find((m) => m.id === a.memberId)
              return (
                <li key={a.id}>
                  {index > 0 && <Divider my={space.row} />}
                  <Group wrap="nowrap" align="flex-start" gap="sm">
                    <Avatar color="indigo.8" variant="filled" autoContrast aria-hidden="true">
                      {member?.initials}
                    </Avatar>
                    <Box className="shrinkable">
                      <Text size="sm">
                        <strong>{member?.name}</strong> {a.message}
                      </Text>
                      <Text size="xs" c="dimmed" component="time" dateTime={a.at} display="block">
                        {formatRelative(a.at)}
                      </Text>
                    </Box>
                  </Group>
                </li>
              )
            })}
          </Stack>
        </Paper>
      </SimpleGrid>
    </Stack>
  )
}
