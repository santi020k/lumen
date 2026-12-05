import { Paper, Progress, SimpleGrid, Stack, Stat, Text } from '@mantine/core'
import type { ReactNode } from 'react'
import type { Project } from '../../data'
import { formatCurrency } from '../../format'
import classes from './Dashboard.module.css'

function Tile({ children }: { children: ReactNode }) {
  return (
    <Paper withBorder p="md">
      <Stack gap="xs">{children}</Stack>
    </Paper>
  )
}

export function StatTiles({ projects }: { projects: Project[] }) {
  const total = projects.length
  const active = projects.filter((project) => project.status === 'active').length
  const atRisk = projects.filter((project) => project.status === 'at-risk').length
  const averageProgress =
    total === 0 ? 0 : Math.round(projects.reduce((sum, project) => sum + project.progress, 0) / total)
  const spent = projects.reduce((sum, project) => sum + project.spent, 0)
  const budget = projects.reduce((sum, project) => sum + project.budget, 0)
  const budgetUsed = budget === 0 ? 0 : Math.round((spent / budget) * 100)

  return (
    <SimpleGrid cols={{ base: 1, xs: 2, lg: 4 }} spacing="md" component="section" aria-label="Summary">
      <Tile>
        <Stat label="Active projects" value={active} />
        <Text size="sm">of {total} projects</Text>
      </Tile>
      <Tile>
        <Stat label="At-risk projects" value={atRisk} />
        <Text size="sm">{atRisk === 1 ? 'needs attention' : 'need attention'}</Text>
      </Tile>
      <Tile>
        <Stat label="Average progress" value={averageProgress} suffix="%" />
        <Progress value={averageProgress} size="sm" aria-label="Average progress across projects" />
      </Tile>
      <Tile>
        <Stat label="Spent vs budget" value={spent} prefix="$" thousandSeparator />
        <Text size="sm">
          of <span className={classes.nowrap}>{formatCurrency(budget)}</span> budget ·{' '}
          <span className={classes.nowrap}>{budgetUsed}% used</span>
        </Text>
      </Tile>
    </SimpleGrid>
  )
}
