import { Alert, Avatar, Group, Paper, Progress, SimpleGrid, Stack, Text, Title } from '@mantine/core'
import { activity, members, type Project } from './data'
import { useDensity } from './density'
import { formatCompact, formatMoney, relativeTime } from './utils'
import classes from './App.module.css'

interface Props {
  projects: Project[]
}

function Tile({ label, value, hint }: { label: string; value: string; hint?: string }) {
  const { pad } = useDensity()
  return (
    <Paper withBorder p={pad} component="section" aria-label={label}>
      <Text size="sm" fw={500}>
        {label}
      </Text>
      <Text fz={28} fw={700} lh={1.2} c="var(--mantine-color-bright)">
        {value}
      </Text>
      {hint && <Text size="xs">{hint}</Text>}
    </Paper>
  )
}

export function Dashboard({ projects }: Props) {
  const { gap, pad } = useDensity()
  const active = projects.filter((p) => p.status === 'active').length
  const atRisk = projects.filter((p) => p.status === 'at-risk').length
  const avg = projects.length
    ? Math.round(projects.reduce((s, p) => s + p.progress, 0) / projects.length)
    : 0
  const spent = projects.reduce((s, p) => s + p.spent, 0)
  const budget = projects.reduce((s, p) => s + p.budget, 0)
  const over = projects.filter((p) => p.spent > p.budget)
  const now = Date.now()
  const gridGap = gap === 'xl' ? 'md' : 'xs'

  return (
    <Stack gap={gap}>
      <Title order={1} size="h2">
        Dashboard
      </Title>

      {over.length > 0 && (
        <Alert color="yellow" variant="default" title="Over budget" className={classes.warning} role="alert">
          <Text size="sm">
            {over.length} {over.length === 1 ? 'project has' : 'projects have'} spent more than{' '}
            {over.length === 1 ? 'its' : 'their'} budget:
          </Text>
          <ul>
            {over.map((p) => (
              <li key={p.id}>
                <Text size="sm" component="span">
                  <strong>{p.name}</strong> — {formatMoney(p.spent)} spent of {formatMoney(p.budget)} (
                  {formatMoney(p.spent - p.budget)} over)
                </Text>
              </li>
            ))}
          </ul>
        </Alert>
      )}

      <SimpleGrid cols={{ base: 1, xs: 2, md: 4 }} spacing={gridGap}>
        <Tile label="Active projects" value={String(active)} />
        <Tile label="At-risk projects" value={String(atRisk)} />
        <Tile label="Average progress" value={`${avg}%`} />
        <Tile
          label="Spent vs budget"
          value={`${formatCompact(spent)} / ${formatCompact(budget)}`}
          hint={`${formatMoney(spent)} of ${formatMoney(budget)}`}
        />
      </SimpleGrid>

      <SimpleGrid cols={{ base: 1, md: 2 }} spacing={gridGap}>
        <Paper withBorder p={pad} component="section" aria-labelledby="progress-title">
          <Title order={2} size="h4" id="progress-title" mb="sm">
            Project progress
          </Title>
          <Stack component="ul" gap="sm" className={classes.list}>
            {projects.map((p) => (
              <li key={p.id}>
                <Group justify="space-between" wrap="nowrap" mb={4}>
                  <Text size="sm" fw={500} truncate>
                    {p.name}
                  </Text>
                  <Text size="sm" className={classes.nowrap}>
                    {p.progress}%
                  </Text>
                </Group>
                <Progress value={p.progress} color="#1864ab" aria-label={`${p.name} progress`} />
              </li>
            ))}
          </Stack>
        </Paper>

        <Paper withBorder p={pad} component="section" aria-labelledby="activity-title">
          <Title order={2} size="h4" id="activity-title" mb="sm">
            Recent activity
          </Title>
          <Stack component="ul" gap="sm" className={classes.list}>
            {activity.map((a) => {
              const m = members.find((x) => x.id === a.memberId)
              return (
                <li key={a.id}>
                  <Group wrap="nowrap" align="flex-start" gap="sm">
                    <Avatar variant="filled" color="#1864ab" radius="xl" aria-hidden="true">
                      {m?.initials ?? '?'}
                    </Avatar>
                    <div className={classes.minw}>
                      <Text size="sm">
                        <strong>{m?.name ?? 'Someone'}</strong> {a.message}
                      </Text>
                      <Text size="xs" component="time" dateTime={a.at} display="block">
                        {relativeTime(a.at, now)}
                      </Text>
                    </div>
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
