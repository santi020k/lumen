import { Group, Paper, Progress, Text, Title } from '@mantine/core'
import { statusMeta } from '../../components/StatusBadge'
import type { Project } from '../../data'
import classes from './Dashboard.module.css'

export function ProgressList({ projects }: { projects: Project[] }) {
  const headingId = 'project-progress-heading'

  return (
    <Paper withBorder p="lg" component="section" aria-labelledby={headingId}>
      <Title order={2} size="h4" id={headingId} mb="md">
        Project progress
      </Title>
      {projects.length === 0 ? (
        <Text size="sm">No projects yet.</Text>
      ) : (
        <ul className={classes.list}>
          {projects.map((project) => (
            <li key={project.id} className={classes.progressItem}>
              <Group justify="space-between" wrap="nowrap" gap="sm">
                <Text size="sm" truncate className={classes.strong}>
                  {project.name}
                </Text>
                <Text size="sm" className={classes.value}>
                  {project.progress}%
                </Text>
              </Group>
              <Progress
                value={project.progress}
                color={statusMeta(project.status).color}
                size="sm"
                aria-label={`${project.name} progress`}
              />
            </li>
          ))}
        </ul>
      )}
    </Paper>
  )
}
