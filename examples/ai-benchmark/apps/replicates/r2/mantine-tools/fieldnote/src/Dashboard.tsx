import { useState } from 'react'
import { Alert, Avatar, Group, List, Paper, Progress, SimpleGrid, Stack, Text, Title } from '@mantine/core'
import { activity, members } from './data'
import type { Project } from './data'
import { formatMoney, formatRelative } from './format'

interface DashboardProps {
  projects: Project[]
}

interface TileProps {
  label: string
  value: string
  note?: string
}

function Tile({ label, value, note }: TileProps) {
  return (
    <Paper withBorder p="md" radius="md" component="dl" m={0}>
      <Text component="dt" size="sm" fw={500}>
        {label}
      </Text>
      <Text component="dd" m={0} mt="xs" fz={28} fw={700} lh={1.1} c="var(--mantine-color-bright)">
        {value}
      </Text>
      {note && (
        <Text component="dd" m={0} mt="xs" size="sm">
          {note}
        </Text>
      )}
    </Paper>
  )
}

export function Dashboard({ projects }: DashboardProps) {
  const [now] = useState(() => Date.now())
  const active = projects.filter(project => project.status === 'active').length
  const atRisk = projects.filter(project => project.status === 'at-risk').length
  const average = projects.length
    ? Math.round(projects.reduce((sum, project) => sum + project.progress, 0) / projects.length)
    : 0
  const spent = projects.reduce((sum, project) => sum + project.spent, 0)
  const budget = projects.reduce((sum, project) => sum + project.budget, 0)
  const overBudget = projects.filter(project => project.spent > project.budget)

  return (
    <Stack gap="lg">
      <div>
        <Title order={1} size="h2">
          Dashboard
        </Title>
        <Text size="sm">A snapshot of every project at a glance.</Text>
      </div>

      {overBudget.length > 0 && (
        <Alert variant="filled" color="yellow.5" autoContrast title="Over budget">
          <Text size="sm" c="inherit">
            {overBudget.length === 1 ? '1 project has' : `${overBudget.length} projects have`} spent more than the
            budget:
          </Text>
          <List size="sm" mt="xs" c="inherit">
            {overBudget.map(project => (
              <List.Item key={project.id}>
                <strong>{project.name}</strong>: {formatMoney(project.spent)} spent of {formatMoney(project.budget)}{' '}
                ({formatMoney(project.spent - project.budget)} over)
              </List.Item>
            ))}
          </List>
        </Alert>
      )}

      <SimpleGrid cols={{ base: 1, xs: 2, md: 4 }} component="section" aria-label="Key figures">
        <Tile label="Active projects" value={String(active)} />
        <Tile label="At-risk projects" value={String(atRisk)} />
        <Tile label="Average progress" value={`${average}%`} />
        <Tile
          label="Spent vs budget"
          value={formatMoney(spent)}
          note={`of ${formatMoney(budget)} total budget`}
        />
      </SimpleGrid>

      <SimpleGrid cols={{ base: 1, md: 2 }} spacing="lg">
        <Paper withBorder p="md" radius="md" component="section" aria-labelledby="progress-heading">
          <Title order={2} size="h4" id="progress-heading" mb="md">
            Project progress
          </Title>
          <List listStyleType="none" spacing="md">
            {projects.map(project => (
              <List.Item key={project.id} styles={{ itemWrapper: { width: '100%' }, itemLabel: { width: '100%' } }}>
                <Group justify="space-between" wrap="nowrap" mb={4}>
                  <Text size="sm" fw={500} truncate>
                    {project.name}
                  </Text>
                  <Text size="sm">{project.progress}%</Text>
                </Group>
                <Progress value={project.progress} aria-label={`${project.name} progress`} />
              </List.Item>
            ))}
          </List>
        </Paper>

        <Paper withBorder p="md" radius="md" component="section" aria-labelledby="activity-heading">
          <Title order={2} size="h4" id="activity-heading" mb="md">
            Recent activity
          </Title>
          <List listStyleType="none" spacing="md">
            {activity.map(entry => {
              const member = members.find(item => item.id === entry.memberId)
              return (
                <List.Item key={entry.id} styles={{ itemWrapper: { width: '100%' }, itemLabel: { width: '100%' } }}>
                  <Group wrap="nowrap" align="flex-start" gap="sm">
                    <Avatar variant="filled" color="blue.9" radius="xl" size="md" aria-hidden="true">
                      {member?.initials ?? '?'}
                    </Avatar>
                    <div>
                      <Text size="sm">
                        <Text span fw={600} c="var(--mantine-color-bright)">
                          {member?.name ?? 'Someone'}
                        </Text>{' '}
                        {entry.message}
                      </Text>
                      <Text size="xs" component="time" dateTime={entry.at} display="block">
                        {formatRelative(entry.at, now)}
                      </Text>
                    </div>
                  </Group>
                </List.Item>
              )
            })}
          </List>
        </Paper>
      </SimpleGrid>
    </Stack>
  )
}
