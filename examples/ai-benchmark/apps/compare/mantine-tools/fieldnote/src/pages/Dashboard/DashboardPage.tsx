import { SimpleGrid, Stack } from '@mantine/core'
import { PageHeader } from '../../components/PageHeader/PageHeader'
import type { Activity, Member, Project } from '../../data'
import { ActivityList } from './ActivityList'
import { OverBudgetAlert } from './OverBudgetAlert'
import { ProgressList } from './ProgressList'
import { StatTiles } from './StatTiles'

interface DashboardPageProps {
  projects: Project[]
  members: Member[]
  activity: Activity[]
}

export function DashboardPage({ projects, members, activity }: DashboardPageProps) {
  const overBudget = projects.filter((project) => project.spent > project.budget)

  return (
    <Stack gap="xl">
      <Stack gap="md">
        <PageHeader title="Dashboard" description="How every project is tracking against schedule and budget." />
        {overBudget.length > 0 && <OverBudgetAlert projects={overBudget} />}
        <StatTiles projects={projects} />
      </Stack>
      <SimpleGrid cols={{ base: 1, md: 2 }} spacing="lg">
        <ProgressList projects={projects} />
        <ActivityList activity={activity} members={members} />
      </SimpleGrid>
    </Stack>
  )
}
